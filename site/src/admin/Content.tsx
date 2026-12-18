import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Rocket, Search, Smartphone, Trash2, Undo2 } from 'lucide-react';
import { BASE, errMsg, supabase } from '../lib/supabase';
import { cls, dateTime } from '../lib/format';
import { DEFAULT_TEXTS } from '../lib/texts';
import type { LocalizedBlock, Section, SectionContent, SectionType, SiteText, StatItem, TimelineItem } from '../lib/types';
import { ImageField } from './media';
import { Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

const TYPE_LABEL: Record<SectionType, string> = {
  hero: 'Bosh ekran (Hero)', products: 'Katalog', about: 'Biz haqimizda', process: 'Ish jarayoni',
  gallery: 'Galereya', contact: 'Aloqa va ariza formasi', custom: "Qo'shimcha bo'lim",
  story: 'Hikoya va iqtibos', timeline: "12 yil tarixi (vaqt chizig'i)", stats: 'Raqamlar',
};
const isApp = (s: Section) => s.key.startsWith('app_');

const eff = (s: Section) => ({
  content: (s.draft ?? s.content) as SectionContent,
  sort: s.draft_sort ?? s.sort,
  enabled: s.draft_enabled ?? s.enabled,
  dirty: s.draft !== null || s.draft_sort !== null || s.draft_enabled !== null,
});

export default function Content() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [tab, setTab] = useState<'sections' | 'app' | 'texts'>('sections');
  const [sections, setSections] = useState<Section[] | null>(null);
  const [texts, setTexts] = useState<SiteText[]>([]);
  const [edit, setEdit] = useState<Section | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [s, t] = await Promise.all([supabase.from('site_sections').select('*'), supabase.from('site_texts').select('*')]);
    if (s.error) toast(errMsg(s.error), 'err');
    setSections(((s.data as Section[]) || []).sort((a, b) => eff(a).sort - eff(b).sort));
    setTexts((t.data as SiteText[]) || []);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const draftCount = (sections || []).filter((s) => eff(s).dirty).length + texts.filter((t) => t.uz_draft !== null || t.ru_draft !== null).length;

  const publish = async () => {
    if (!await ask("Barcha qoralama o'zgarishlar saytda e'lon qilinsinmi?")) return;
    setBusy(true);
    const { error } = await supabase.rpc('site_publish');
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast("E'lon qilindi — saytda ko'rinadi"); load();
  };

  const discard = async () => {
    if (!await ask("Barcha e'lon qilinmagan o'zgarishlar bekor qilinsinmi?", true)) return;
    const { error } = await supabase.rpc('site_discard_drafts');
    if (error) return toast(errMsg(error), 'err');
    toast('Qoralama bekor qilindi'); load();
  };

  const setDraftField = async (s: Section, v: Partial<Pick<Section, 'draft' | 'draft_sort' | 'draft_enabled'>>) => {
    const { error } = await supabase.from('site_sections').update(v).eq('id', s.id);
    if (error) { toast(errMsg(error), 'err'); return false; }
    return true;
  };

  const shown = (sections || []).filter((s) => (tab === 'app' ? isApp(s) : !isApp(s)));
  const move = async (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= shown.length) return;
    const arr = [...shown];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    const base = tab === 'app' ? 101 : 1;
    await Promise.all(arr.map((s, k) => (eff(s).sort !== k + base ? setDraftField(s, { draft_sort: k + base }) : null)));
    load();
  };

  const addCustom = async () => {
    const max = Math.max(0, ...(sections || []).filter((s) => !isApp(s)).map((s) => eff(s).sort));
    const key = 'custom-' + Date.now().toString(36);
    const { data, error } = await supabase.from('site_sections').insert({
      key, type: 'custom', sort: max + 1, enabled: false, content: {},
      draft: { uz: { title: "Yangi bo'lim" }, ru: { title: 'Новый раздел' } }, draft_sort: max + 1, draft_enabled: true,
    }).select().single();
    if (error) return toast(errMsg(error), 'err');
    await load(); setEdit(data as Section);
  };

  const removeCustom = async (s: Section) => {
    if (!await ask("Bo'lim butunlay o'chirilsinmi? (Vaqtincha yashirish uchun “Ko'rsatish” tugmasini o'chiring)", true)) return;
    const { error } = await supabase.from('site_sections').delete().eq('id', s.id);
    if (error) return toast(errMsg(error), 'err');
    load();
  };

  return (
    <div>
      <PageHeader title="Sayt kontenti" subtitle="O'zgarishlar avval qoralama sifatida saqlanadi. Ko'rib chiqing, keyin e'lon qiling."
        actions={<>
          <a className="a-btn-o" href={BASE + (tab === 'app' ? 'ilova/?preview=1' : '?preview=1')} target="_blank" rel="noopener"><Eye size={16} />Preview</a>
          {draftCount > 0 && <button className="a-btn-o" onClick={discard}><Undo2 size={16} />Bekor qilish</button>}
          <button className="a-btn-gold" disabled={busy || draftCount === 0} onClick={publish}><Rocket size={16} />E'lon qilish{draftCount ? ` (${draftCount})` : ''}</button>
        </>} />

      <div className="mb-4 flex rounded-lg border border-slate-200 bg-white p-0.5 sm:w-fit">
        <button onClick={() => setTab('sections')} className={cls('flex-1 rounded-md px-4 py-1.5 text-sm font-semibold', tab === 'sections' ? 'bg-slate-900 text-white' : 'text-slate-600')}>Bo'limlar</button>
        <button onClick={() => setTab('app')} className={cls('flex flex-1 items-center justify-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-semibold', tab === 'app' ? 'bg-slate-900 text-white' : 'text-slate-600')}><Smartphone size={14} />Ilova</button>
        <button onClick={() => setTab('texts')} className={cls('flex-1 rounded-md px-4 py-1.5 text-sm font-semibold', tab === 'texts' ? 'bg-slate-900 text-white' : 'text-slate-600')}>Barcha matnlar</button>
      </div>

      {tab === 'app' && (
        <div className="mb-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 ring-1 ring-emerald-100">
          Mobil ilova bo'limlari: <a className="font-semibold underline" href={BASE + 'ilova/'} target="_blank" rel="noopener">ilovani ochish</a>. Mahsulotlar, galereya, telefon va manzil sayt bilan umumiy.
        </div>
      )}
      {tab !== 'texts' && (!sections ? <Loading /> : (
        <div className="a-card !p-0">
          <div className="divide-y divide-slate-100">
            {shown.map((s, i) => {
              const e = eff(s);
              const title = (e.content.uz?.title || '').slice(0, 60);
              return (
                <div key={s.id} className={cls('flex items-center gap-3 p-3', !e.enabled && 'bg-slate-50')}>
                  <div className="flex flex-col gap-0.5">
                    <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Yuqoriga"><ArrowUp size={14} /></button>
                    <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === shown.length - 1} onClick={() => move(i, 1)} aria-label="Pastga"><ArrowDown size={14} /></button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className={cls('font-semibold', e.enabled ? 'text-slate-900' : 'text-slate-400')}>{TYPE_LABEL[s.type]}</span>{e.dirty && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700">Qoralama</span>}</div>
                    <div className="truncate text-xs text-slate-500">{title || '—'} · yangilangan {dateTime(s.updated_at)}</div>
                  </div>
                  <Toggle checked={e.enabled} onChange={async (v) => { if (await setDraftField(s, { draft_enabled: v })) load(); }} />
                  <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setEdit(s)} aria-label="Tahrirlash"><Pencil size={17} /></button>
                  {s.type === 'custom' && <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => removeCustom(s)} aria-label="O'chirish"><Trash2 size={17} /></button>}
                </div>
              );
            })}
          </div>
          {tab === 'sections' && <div className="border-t border-slate-100 p-3"><button className="a-btn-o" onClick={addCustom}><Plus size={16} />Yangi bo'lim qo'shish</button></div>}
        </div>
      ))}

      {tab === 'texts' && <TextsEditor texts={texts} onSaved={load} />}

      {edit && <SectionEditor s={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {node}
    </div>
  );
}

/* ---------------- Bo'lim muharriri ---------------- */
function SectionEditor({ s, onClose, onSaved }: { s: Section; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [c, setC] = useState<SectionContent>(() => JSON.parse(JSON.stringify(s.draft ?? s.content ?? {})));
  const [busy, setBusy] = useState(false);
  const t = s.type;
  const setL = (lang: 'uz' | 'ru', v: Partial<LocalizedBlock>) => setC({ ...c, [lang]: { ...(c[lang] || {}), ...v } });

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from('site_sections').update({ draft: c }).eq('id', s.id);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast("Qoralama saqlandi. Saytda ko'rinishi uchun “E'lon qilish”ni bosing."); onSaved();
  };

  const langCol = (lang: 'uz' | 'ru') => {
    const b = c[lang] || {};
    return (
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{lang === 'uz' ? "O'zbekcha" : 'Русский'}</div>
        <Field label="Sarlavha"><input className="a-input" value={b.title || ''} onChange={(e) => setL(lang, { title: e.target.value })} /></Field>
        {s.key === 'hero' && (
          <Field label="Shior (sarlavha ostida)" hint="Masalan: Xotirani ehtirom bilan abadiylashtiramiz."><input className="a-input" value={b.tagline || ''} onChange={(e) => setL(lang, { tagline: e.target.value })} /></Field>
        )}
        {['hero', 'products', 'gallery', 'contact', 'custom', 'process', 'timeline', 'stats'].includes(t) && (
          <Field label="Qo'shimcha matn"><textarea className="a-input min-h-[70px]" value={b.subtitle || ''} onChange={(e) => setL(lang, { subtitle: e.target.value })} /></Field>
        )}
        {['about', 'custom', 'story'].includes(t) && (
          <Field label="Asosiy matn"><textarea className="a-input min-h-[140px]" value={b.body || ''} onChange={(e) => setL(lang, { body: e.target.value })} /></Field>
        )}
        {t === 'hero' && <>
          <Field label="1-tugma matni"><input className="a-input" value={b.btn1 || ''} onChange={(e) => setL(lang, { btn1: e.target.value })} /></Field>
          <Field label="2-tugma matni"><input className="a-input" value={b.btn2 || ''} onChange={(e) => setL(lang, { btn2: e.target.value })} /></Field>
        </>}
        {t === 'story' && <>
          <Field label="Iqtibos (ixtiyoriy)" hint="Masalan, asoschining so'zlari"><textarea className="a-input min-h-[70px]" value={b.quote || ''} onChange={(e) => setL(lang, { quote: e.target.value })} /></Field>
          <Field label="Iqtibos muallifi"><input className="a-input" value={b.quote_author || ''} onChange={(e) => setL(lang, { quote_author: e.target.value })} /></Field>
        </>}
        {t === 'custom' && <Field label="Tugma matni (ixtiyoriy)"><input className="a-input" value={b.btn1 || ''} onChange={(e) => setL(lang, { btn1: e.target.value })} /></Field>}
        {t === 'process' && (
          <div className="space-y-2">
            <div className="a-label">Qadamlar</div>
            {(b.steps || []).map((st, i) => (
              <div key={i} className="rounded-lg border border-slate-200 p-2">
                <div className="flex gap-2">
                  <input className="a-input" placeholder="Sarlavha" value={st.t} onChange={(e) => setL(lang, { steps: (b.steps || []).map((x, j) => (j === i ? { ...x, t: e.target.value } : x)) })} />
                  <button className="a-btn-danger !px-2" onClick={() => setL(lang, { steps: (b.steps || []).filter((_, j) => j !== i) })} aria-label="O'chirish"><Trash2 size={14} /></button>
                </div>
                <input className="a-input mt-1.5" placeholder="Tavsif" value={st.d} onChange={(e) => setL(lang, { steps: (b.steps || []).map((x, j) => (j === i ? { ...x, d: e.target.value } : x)) })} />
              </div>
            ))}
            <button className="a-btn-o !py-1.5 text-xs" onClick={() => setL(lang, { steps: [...(b.steps || []), { t: '', d: '' }] })}><Plus size={14} />Qadam qo'shish</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <Modal open wide title={TYPE_LABEL[t]} onClose={onClose}
      footer={<><button className="a-btn-o" onClick={onClose}>Bekor</button><button className="a-btn" disabled={busy} onClick={save}>Qoralamaga saqlash</button></>}>
      <div className="grid gap-6 md:grid-cols-2">{langCol('uz')}{langCol('ru')}</div>
      {t === 'stats' && <StatsEditor items={(c.items || []) as StatItem[]} onChange={(items) => setC({ ...c, items })} />}
      {t === 'timeline' && <TimelineEditor items={(c.items || []) as TimelineItem[]} onChange={(items) => setC({ ...c, items })} />}
      {s.key === 'app_hero' && (
        <div className="mt-5 max-w-xs"><Field label="Tashkil topgan yil" hint="Ilovadagi “… yillik mehnat” shu yildan hisoblanadi">
          <input className="a-input" inputMode="numeric" value={c.since ?? 2014} onChange={(e) => setC({ ...c, since: Number(e.target.value.replace(/\D/g, '')) || undefined })} />
        </Field></div>
      )}
      {['hero', 'about', 'custom', 'story'].includes(t) && (
        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <ImageField label="Rasm (kompyuter)" value={c.image} onChange={(url) => setC({ ...c, image: url })} folder={t === 'hero' ? 'hero' : 'general'} aspect={s.key === 'hero' ? 4 / 3 : t === 'hero' ? 16 / 9 : 4 / 5} hint={s.key === 'hero' ? "Real ish fotosi, 4:3, kamida 1200px. Marhum ismi va yuzi ko'rinmasin (yoki xiralashtirilsin)" : t === 'hero' ? 'Tavsiya: 16:9, kamida 1920px' : undefined} />
          <ImageField label="Rasm (telefon uchun, ixtiyoriy)" value={c.image_mobile} onChange={(url) => setC({ ...c, image_mobile: url })} folder={t === 'hero' ? 'hero' : 'general'} aspect={t === 'hero' ? 9 / 16 : 4 / 5} hint="Bo'sh bo'lsa kompyuter rasmi ishlatiladi" />
        </div>
      )}
      {t === 'hero' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="1-tugma havolasi" hint="Masalan: /buyurtma, #contact, /katalog, tel:+998..."><input className="a-input" value={c.btn1_link || ''} onChange={(e) => setC({ ...c, btn1_link: e.target.value })} /></Field>
          <Field label="2-tugma havolasi"><input className="a-input" value={c.btn2_link || ''} onChange={(e) => setC({ ...c, btn2_link: e.target.value })} /></Field>
        </div>
      )}
      {t === 'custom' && (
        <div className="mt-5"><Field label="Tugma havolasi"><input className="a-input" value={c.btn1_link || ''} onChange={(e) => setC({ ...c, btn1_link: e.target.value })} /></Field></div>
      )}
      {t === 'contact' && <div className="mt-5"><Toggle checked={c.show_map !== false} onChange={(v) => setC({ ...c, show_map: v })} label="Xaritani ko'rsatish (Sozlamalar → Google Maps embed)" /></div>}
      {t === 'gallery' && <p className="mt-5 text-xs text-slate-500">Galereya rasmlari “Rasmlar” bo'limida boshqariladi.</p>}
      {t === 'products' && <p className="mt-5 text-xs text-slate-500">Bu bo'limda “Tavsiya etilgan” mahsulotlar (bo'lmasa — oxirgi 8 tasi) ko'rsatiladi.</p>}
    </Modal>
  );
}

/* ---------------- Matnlar muharriri ---------------- */
function TextsEditor({ texts, onSaved }: { texts: SiteText[]; onSaved: () => void }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const byKey = new Map(texts.map((t) => [t.key, t]));
    return Object.entries(DEFAULT_TEXTS).map(([key, d]) => {
      const r = byKey.get(key);
      return {
        key, grp: d.grp,
        uz: r ? (r.uz_draft ?? (r.uz || d.uz)) : d.uz,
        ru: r ? (r.ru_draft ?? (r.ru || d.ru)) : d.ru,
        dirty: Boolean(r && (r.uz_draft !== null || r.ru_draft !== null)),
        exists: Boolean(r), defUz: d.uz, defRu: d.ru,
      };
    });
  }, [texts]);

  const save = async (key: string, lang: 'uz' | 'ru', value: string) => {
    const row = rows.find((r) => r.key === key);
    if (!row || row[lang] === value) return;
    const field = lang === 'uz' ? 'uz_draft' : 'ru_draft';
    const { error } = row.exists
      ? await supabase.from('site_texts').update({ [field]: value }).eq('key', key)
      : await supabase.from('site_texts').insert({ key, grp: row.grp, uz: row.defUz, ru: row.defRu, [field]: value });
    if (error) return toast(errMsg(error), 'err');
    onSaved();
  };

  const groups = Array.from(new Set(rows.map((r) => r.grp)));
  const ql = q.toLowerCase();
  return (
    <div className="space-y-4">
      <div className="relative sm:w-80">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="a-input !pl-9" placeholder="Matn qidirish…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {groups.map((g) => {
        const list = rows.filter((r) => r.grp === g && (!q || (r.uz + r.ru + r.key).toLowerCase().includes(ql)));
        if (!list.length) return null;
        return (
          <div key={g} className="a-card !p-0">
            <div className="border-b border-slate-100 px-4 py-3 font-bold">{g}</div>
            <div className="divide-y divide-slate-100">
              {list.map((r) => (
                <div key={r.key} className="grid gap-2 p-3 md:grid-cols-[160px_1fr_1fr] md:items-center">
                  <div className="font-mono text-[11px] text-slate-400">{r.key}{r.dirty && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-700">qoralama</span>}</div>
                  <input className="a-input" defaultValue={r.uz} key={'uz' + r.uz} onBlur={(e) => save(r.key, 'uz', e.target.value)} aria-label="O'zbekcha" />
                  <input className="a-input" defaultValue={r.ru} key={'ru' + r.ru} onBlur={(e) => save(r.key, 'ru', e.target.value)} aria-label="Русский" />
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-slate-400">Har bir maydon o'zgartirilgach (maydondan chiqqanda) qoralamaga saqlanadi. Saytda ko'rinishi uchun “E'lon qilish”ni bosing.</p>
    </div>
  );
}

/* ---------------- Ilova: raqamlar muharriri ---------------- */
function StatsEditor({ items, onChange }: { items: StatItem[]; onChange: (v: StatItem[]) => void }) {
  const set = (i: number, v: Partial<StatItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...v } : x)));
  return (
    <div className="mt-6 border-t border-slate-100 pt-5">
      <div className="a-label">Raqamlar (faqat haqiqiy ma'lumot kiriting)</div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-[70px_50px_1fr_1fr_auto] items-center gap-2">
            <input className="a-input" placeholder="12" value={it.value} onChange={(e) => set(i, { value: e.target.value })} aria-label="Qiymat" />
            <input className="a-input" placeholder="+" value={it.suffix || ''} onChange={(e) => set(i, { suffix: e.target.value })} aria-label="Belgi" />
            <input className="a-input" placeholder="yillik tajriba" value={it.uz} onChange={(e) => set(i, { uz: e.target.value })} aria-label="O'zbekcha" />
            <input className="a-input" placeholder="лет опыта" value={it.ru} onChange={(e) => set(i, { ru: e.target.value })} aria-label="Ruscha" />
            <button className="a-btn-danger !px-2" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="O'chirish"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      <button className="a-btn-o mt-2 !py-1.5 text-xs" onClick={() => onChange([...items, { value: '', suffix: '', uz: '', ru: '' }])}><Plus size={14} />Raqam qo'shish</button>
      <p className="mt-2 text-xs text-slate-400">Masalan: “500+ o'rnatilgan yodgorlik”, “8 nafar usta”. Ilovada 0 dan sanab chiqadi.</p>
    </div>
  );
}

/* ---------------- Ilova: 12 yil tarixi muharriri ---------------- */
function TimelineEditor({ items, onChange }: { items: TimelineItem[]; onChange: (v: TimelineItem[]) => void }) {
  const set = (i: number, v: Partial<TimelineItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const sorted = items.map((it, i) => ({ it, i })).sort((a, b) => Number(a.it.year) - Number(b.it.year));
  return (
    <div className="mt-6 border-t border-slate-100 pt-5">
      <div className="a-label">Tarix voqealari (yil bo'yicha avtomatik tartiblanadi)</div>
      <div className="space-y-3">
        {sorted.map(({ it, i }) => (
          <div key={i} className="rounded-xl border border-slate-200 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input className="a-input !w-24" inputMode="numeric" placeholder="Yil" value={it.year} onChange={(e) => set(i, { year: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
              <select className="a-input !w-auto" value={it.kind || 'milestone'} onChange={(e) => set(i, { kind: e.target.value as TimelineItem['kind'] })}>
                <option value="milestone">Yutuq / bosqich</option><option value="trial">Sinov / qiyinchilik</option><option value="award">Mukofot</option>
              </select>
              <button className="a-btn-danger ml-auto !px-2" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="O'chirish"><Trash2 size={14} /></button>
            </div>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="space-y-1.5">
                <input className="a-input" placeholder="Sarlavha (O'zbekcha)" value={it.uz?.t || ''} onChange={(e) => set(i, { uz: { t: e.target.value, d: it.uz?.d || '' } })} />
                <textarea className="a-input min-h-[60px]" placeholder="Tavsif (O'zbekcha)" value={it.uz?.d || ''} onChange={(e) => set(i, { uz: { t: it.uz?.t || '', d: e.target.value } })} />
              </div>
              <div className="space-y-1.5">
                <input className="a-input" placeholder="Заголовок (Русский)" value={it.ru?.t || ''} onChange={(e) => set(i, { ru: { t: e.target.value, d: it.ru?.d || '' } })} />
                <textarea className="a-input min-h-[60px]" placeholder="Описание (Русский)" value={it.ru?.d || ''} onChange={(e) => set(i, { ru: { t: it.ru?.t || '', d: e.target.value } })} />
              </div>
            </div>
            <div className="mt-2"><ImageField label="Rasm (ixtiyoriy)" value={it.image} onChange={(url) => set(i, { image: url })} folder="gallery" aspect={16 / 10} /></div>
          </div>
        ))}
      </div>
      <button className="a-btn-o mt-3 !py-1.5 text-xs" onClick={() => onChange([...items, { year: String(new Date().getFullYear()), kind: 'milestone', uz: { t: '', d: '' }, ru: { t: '', d: '' }, image: '' }])}><Plus size={14} />Voqea qo'shish</button>
      <p className="mt-2 text-xs text-slate-400">Qiyin kunlarni ham, yutuqlarni ham yozing — mijoz 12 yillik yo'lni his qilsin. Faqat haqiqiy voqealar.</p>
    </div>
  );
}
