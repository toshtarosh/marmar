#!/usr/bin/env python3
"""
MARMAR — kunlik zaxira nusxa (backup).

Nima qiladi:
  1. Supabase bazasidagi barcha jadvallarni (public sxema: tuzilishi + ma'lumotlari) oladi.
  2. Xodimlar login ma'lumotlarini (auth.users, auth.identities) oladi.
  3. Supabase Storage'dagi rasm va fayllarni yuklab oladi.
  4. Hammasini AES-256 parolli ZIP qiladi va out/ papkasiga qo'yadi
     (GitHub Actions uni "artifact" sifatida 90 kun saqlaydi).

GitHub Secrets (Settings > Secrets and variables > Actions):
  SUPABASE_DB_URL        Session pooler ulanish manzili (faqat o'qiydigan foydalanuvchi bilan)
  BACKUP_PASSWORD        ZIP paroli (majburiy — repo ochiq, parolsiz zaxira qilinmaydi)
  SUPABASE_URL           https://<loyiha>.supabase.co (rasmlar uchun)
  SUPABASE_SERVICE_KEY   ixtiyoriy: yopiq bucket'lardagi fayllar uchun secret kalit
"""
from __future__ import annotations

import datetime as dt
import os
import pathlib
import re
import subprocess
import sys
import tempfile
from urllib.parse import quote
from zoneinfo import ZoneInfo

import requests

TZ = ZoneInfo("Asia/Tashkent")
HTTP_TIMEOUT = 60

RESTORE_NOTE = """MARMAR zaxira nusxasi — qanday tiklanadi
=========================================

Fayllar:
  public.sql   — barcha jadvallar: tuzilishi, ma'lumotlari, RLS qoidalari, funksiyalar
  auth.sql     — xodimlar loginlari (auth.users, auth.identities), faqat ma'lumot
  storage/     — Supabase Storage'dagi rasm va fayllar (bucket/papka/fayl)
  HISOBOT.txt  — shu zaxira haqida qisqa ma'lumot

Tiklash (yangi yoki tozalangan Supabase loyihasiga, kompyuterda):
  1) psql "YANGI_ULANISH_MANZILI" -v ON_ERROR_STOP=1 -f public.sql
  2) psql "YANGI_ULANISH_MANZILI" -f auth.sql
  3) storage/ ichidagi fayllarni xuddi shu bucket nomlari bilan qayta yuklash

O'zingiz qilmang, shubha bo'lsa Claude'dan yordam so'rang — eski bazaning
ustiga yozib yuborish ma'lumotni o'chirib yuborishi mumkin.
"""


def env(name: str, required: bool = True) -> str:
    value = os.environ.get(name, "").strip()
    if required and not value:
        raise RuntimeError(f"{name} sozlanmagan (GitHub Secrets'ga qo'shing)")
    return value


def candidate_urls(db_url: str) -> list[str]:
    """Supabase pooler aws-0-... yoki aws-1-... bo'lishi mumkin — ikkalasini sinaymiz."""
    urls = [db_url]
    m = re.search(r"aws-([01])-", db_url)
    if m:
        other = "1" if m.group(1) == "0" else "0"
        urls.append(db_url.replace(f"aws-{m.group(1)}-", f"aws-{other}-", 1))
    return urls


def run(cmd: list[str], secret: str) -> subprocess.CompletedProcess:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        err = res.stderr.replace(secret, "***").strip()[-800:]
        raise RuntimeError(f"{pathlib.Path(cmd[0]).name} xatosi: {err}")
    return res


# ---------------------------------------------------------------- Database
def pick_working_url(psql: str, db_url: str) -> str:
    last = None
    for url in candidate_urls(db_url):
        try:
            run([psql, url, "-At", "-c", "select 1"], url)
            return url
        except RuntimeError as exc:
            last = exc
    raise last  # type: ignore[misc]


def dump_database(pg_dump: str, db_url: str, work: pathlib.Path, warnings: list[str]) -> int:
    public_sql = work / "public.sql"
    run([pg_dump, "--dbname", db_url, "--no-owner", "--quote-all-identifiers",
         "--schema=public", "--file", str(public_sql)], db_url)
    tables = len(re.findall(r"^CREATE TABLE ", public_sql.read_text(encoding="utf-8"), re.M))
    try:
        run([pg_dump, "--dbname", db_url, "--no-owner", "--quote-all-identifiers", "--data-only",
             "--table=auth.users", "--table=auth.identities", "--file", str(work / "auth.sql")], db_url)
    except RuntimeError as exc:  # loginlar olinmasa ham asosiy zaxira davom etadi
        warnings.append(f"Loginlar (auth) olinmadi: {exc}")
    return tables


def row_counts(psql: str, db_url: str) -> str:
    sql = ("select relname || ': ' || n_live_tup from pg_stat_user_tables "
           "where schemaname = 'public' order by relname")
    return run([psql, db_url, "-At", "-c", sql], db_url).stdout.strip()


# ---------------------------------------------------------------- Storage
def dump_storage(psql: str, db_url: str, base: str, key: str, work: pathlib.Path,
                 warnings: list[str]) -> tuple[int, int]:
    sql = ("select b.id, b.public, o.name from storage.objects o "
           "join storage.buckets b on b.id = o.bucket_id where o.name is not null order by 1, 3")
    rows = [line.split("|", 2) for line in run([psql, db_url, "-At", "-c", sql], db_url).stdout.splitlines() if line]
    s = requests.Session()
    if key:
        s.headers["apikey"] = key
        if not key.startswith("sb_"):
            s.headers["Authorization"] = f"Bearer {key}"
    saved = skipped = 0
    for bucket, is_public, name in rows:
        path = quote(name, safe="/")
        if is_public == "t":
            url = f"{base}/storage/v1/object/public/{bucket}/{path}"
        elif key:
            url = f"{base}/storage/v1/object/authenticated/{bucket}/{path}"
        else:
            skipped += 1
            continue
        r = s.get(url, timeout=HTTP_TIMEOUT)
        if r.status_code != 200:
            warnings.append(f"Fayl olinmadi ({r.status_code}): {bucket}/{name}")
            continue
        target = work / "storage" / bucket / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(r.content)
        saved += 1
    if skipped:
        warnings.append(f"Yopiq bucket'dagi {skipped} ta fayl olinmadi (SUPABASE_SERVICE_KEY yo'q)")
    return saved, skipped


# ---------------------------------------------------------------- ZIP
def make_zip(src: pathlib.Path, out: pathlib.Path, password: str) -> None:
    import pyzipper  # AES-256 shifrlash (7-Zip, WinRAR ocha oladi)

    with pyzipper.AESZipFile(out, "w", compression=pyzipper.ZIP_DEFLATED, encryption=pyzipper.WZ_AES) as zf:
        zf.setpassword(password.encode())
        for p in sorted(src.rglob("*")):
            if p.is_file():
                zf.write(p, p.relative_to(src).as_posix())


def human(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024:
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return f"{n:.1f} TB"


# ---------------------------------------------------------------- main
def main() -> int:
    now = dt.datetime.now(TZ)
    db_url = env("SUPABASE_DB_URL")
    password = env("BACKUP_PASSWORD")
    if len(password) < 16:
        raise RuntimeError("BACKUP_PASSWORD juda qisqa (kamida 16 belgi) — repo ochiq, zaif parol xavfli")
    sb_url = env("SUPABASE_URL", required=False).rstrip("/")
    sb_key = env("SUPABASE_SERVICE_KEY", required=False)
    pg_dump = env("PG_DUMP", required=False) or "pg_dump"
    psql = env("PSQL", required=False) or "psql"
    warnings: list[str] = []

    db_url = pick_working_url(psql, db_url)
    with tempfile.TemporaryDirectory() as tmp:
        work = pathlib.Path(tmp) / "marmar"
        work.mkdir()
        (work / "TIKLASH.txt").write_text(RESTORE_NOTE, encoding="utf-8")

        tables = dump_database(pg_dump, db_url, work, warnings)
        counts = row_counts(psql, db_url)

        files = "olinmadi (SUPABASE_URL yo'q)"
        if sb_url:
            try:
                saved, _ = dump_storage(psql, db_url, sb_url, sb_key, work, warnings)
                files = f"{saved} ta"
            except Exception as exc:  # rasmlar olinmasa ham baza zaxirasi saqlanadi
                warnings.append(f"Rasmlar olinmadi: {type(exc).__name__}: {str(exc)[:200]}")

        report = [f"MARMAR zaxira nusxa — {now:%d.%m.%Y %H:%M} (Toshkent)",
                  f"Jadvallar: {tables} ta", f"Rasm/fayllar: {files}", ""]
        report += [f"OGOHLANTIRISH: {w}" for w in warnings]
        report += ["", "Jadvallardagi qatorlar soni:", counts]
        (work / "HISOBOT.txt").write_text("\n".join(report) + "\n", encoding="utf-8")

        out_dir = pathlib.Path(os.environ.get("BACKUP_OUT_DIR", "out"))
        out_dir.mkdir(parents=True, exist_ok=True)
        zip_path = out_dir / f"marmar-zaxira-{now:%Y-%m-%d_%H%M}.zip"
        make_zip(work, zip_path, password)

    # Faqat umumiy ma'lumot chiqadi — repo ochiq, loglarni hamma ko'radi
    print(f"Zaxira tayyor: {zip_path.name}, {human(zip_path.stat().st_size)}, "
          f"jadvallar: {tables}, fayllar: {files}")
    for w in warnings:
        print(f"::warning::{w[:300]}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"::error::Zaxira olinmadi: {exc}", file=sys.stderr)
        sys.exit(1)
