import { MapPin, Plus, Trash2 } from 'lucide-react';
import type { Branch } from '../lib/types';
import { parseCoords } from '../features/branchMap';

const slug = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);

export function cleanBranches(list: Branch[]): Branch[] {
  const seen = new Set<string>();
  return list.filter((b) => b.name_uz.trim()).map((b) => {
    let id = (b.id || slug(b.name_uz) || 'filial').replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'filial';
    while (seen.has(id)) id += '-2';
    seen.add(id);
    const num = (x: unknown) => (x === null || x === '' || x === undefined || !Number.isFinite(Number(x)) ? null : Number(x));
    return { ...b, id, name_uz: b.name_uz.trim(), name_ru: b.name_ru.trim(), address_uz: b.address_uz.trim(), address_ru: b.address_ru.trim(),
      phone: b.phone.trim(), map_link: b.map_link.trim(), lat: num(b.lat), lng: num(b.lng) };
  });
}

const empty = (): Branch => ({ id: '', name_uz: '', name_ru: '', address_uz: '', address_ru: '', phone: '', hours_uz: '', hours_ru: '', map_link: '', lat: null, lng: null });

/** Admin → Sozlamalar → Filiallar */
export default function BranchesEditor({ value, onChange }: { value: Branch[]; onChange: (v: Branch[]) => void }) {
  const upd = (i: number, p: Partial<Branch>) => onChange(value.map((b, j) => (j === i ? { ...b, ...p } : b)));
  return (
    <div className="space-y-3">
      {value.map((b, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-3">
          <div className="flex items-center gap-2">
            <MapPin size={16} className="text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">{b.name_uz || 'Yangi filial'}</span>
            {b.id && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">{b.id}</span>}
            <button type="button" className="a-btn-danger ml-auto" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input className="a-input" placeholder="Nomi (o'zbekcha), masalan: Do'stlik filiali" value={b.name_uz} onChange={(e) => upd(i, { name_uz: e.target.value })} />
            <input className="a-input" placeholder="Nomi (ruscha)" value={b.name_ru} onChange={(e) => upd(i, { name_ru: e.target.value })} />
            <input className="a-input" placeholder="Manzil (o'zbekcha)" value={b.address_uz} onChange={(e) => upd(i, { address_uz: e.target.value })} />
            <input className="a-input" placeholder="Manzil (ruscha)" value={b.address_ru} onChange={(e) => upd(i, { address_ru: e.target.value })} />
            <input className="a-input" placeholder="Telefon (bo'sh bo'lsa umumiy raqam)" value={b.phone} onChange={(e) => upd(i, { phone: e.target.value })} />
            <input className="a-input" placeholder="Ish vaqti (bo'sh bo'lsa umumiy)" value={b.hours_uz} onChange={(e) => upd(i, { hours_uz: e.target.value })} />
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_120px_120px]">
            <input className="a-input" placeholder="Xarita havolasi (Google yoki Yandex → Ulashish)" value={b.map_link}
              onChange={(e) => { const link = e.target.value; const c = parseCoords(link); upd(i, c ? { map_link: link, lat: c.lat, lng: c.lng } : { map_link: link }); }} />
            <input className="a-input" placeholder="Kenglik (lat)" inputMode="decimal" value={b.lat ?? ''} onChange={(e) => upd(i, { lat: e.target.value === '' ? null : (e.target.value as unknown as number) })} />
            <input className="a-input" placeholder="Uzunlik (lng)" inputMode="decimal" value={b.lng ?? ''} onChange={(e) => upd(i, { lng: e.target.value === '' ? null : (e.target.value as unknown as number) })} />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Koordinata bo'lsa saytda xarita oynasi va «Yo'l ko'rsatish» tugmasi chiqadi. Havola qisqa (maps.app.goo.gl) bo'lsa koordinatani qo'lda yozing.</p>
        </div>
      ))}
      <button type="button" className="a-btn-o" onClick={() => onChange([...value, empty()])}><Plus size={15} />Filial qo'shish</button>
    </div>
  );
}
