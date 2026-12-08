import { Plus, Trash2 } from 'lucide-react';
import type { SillSettings, SillStone } from '../lib/types';
import { Field, Toggle } from './ui';

const nid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/** Saqlashdan oldin: bo'sh nomlarni olib tashlash, eni bosqichlarini o'sish tartibida saralash (narxlar ham birga) */
export function cleanSill(v: SillSettings): SillSettings {
  const order = v.widths.map((w, i) => ({ w: Math.round(Number(w) || 0), i })).filter((x) => x.w > 0).sort((a, b) => a.w - b.w);
  const seen = new Set<number>();
  const uniq = order.filter((x) => (seen.has(x.w) ? false : (seen.add(x.w), true)));
  return {
    ...v,
    widths: uniq.map((x) => x.w),
    stones: v.stones.filter((s) => s.uz.trim()).map((s) => ({
      ...s, uz: s.uz.trim(), ru: s.ru.trim(),
      prices: uniq.map((x) => Math.max(0, Math.round(Number(s.prices[x.i]) || 0))),
      colors: s.colors.filter((c) => c.uz.trim()).map((c) => ({ ...c, uz: c.uz.trim(), ru: c.ru.trim(), hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#888888' })),
    })),
    edges: v.edges.filter((e) => e.uz.trim()).map((e) => ({ ...e, uz: e.uz.trim(), ru: e.ru.trim(), price: Math.max(0, Math.round(Number(e.price) || 0)) })),
  };
}

/** Admin → Sozlamalar → Padakolnik: toshlar, ranglar, 1 metr narxi (eniga qarab), qirralar */
export default function SillEditor({ value: v, onChange }: { value: SillSettings; onChange: (v: SillSettings) => void }) {
  const set = (p: Partial<SillSettings>) => onChange({ ...v, ...p });
  const updStone = (i: number, p: Partial<SillStone>) => set({ stones: v.stones.map((s, j) => (j === i ? { ...s, ...p } : s)) });

  return (
    <div className="space-y-4">
      <Toggle checked={v.enabled} onChange={(x) => set({ enabled: x })} label="Saytda va ilovada «Padakolnik» sahifasini ko'rsatish" />

      <div>
        <div className="a-label">1 metr uzunlik narxi, so'm — eniga qarab</div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-3 py-2 font-semibold text-slate-600">Tosh</th>
                {v.widths.map((w, wi) => (
                  <th key={wi} className="px-2 py-2 font-semibold text-slate-600">
                    <div className="flex items-center gap-1">
                      <span className="whitespace-nowrap">≤</span>
                      <input className="a-input !h-8 !w-16 !px-2 !py-1 text-center" type="number" min={1} max={300} value={w}
                        onChange={(e) => set({ widths: v.widths.map((x, j) => (j === wi ? Number(e.target.value) || 0 : x)) })} aria-label="Eni, sm" />
                      <span className="whitespace-nowrap">sm</span>
                      {v.widths.length > 1 && (
                        <button type="button" className="ml-0.5 text-slate-400 hover:text-red-600" title="Ustunni o'chirish"
                          onClick={() => set({ widths: v.widths.filter((_, j) => j !== wi), stones: v.stones.map((s) => ({ ...s, prices: s.prices.filter((_, j) => j !== wi) })) })}>
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {v.stones.map((s, si) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-semibold">{s.uz || '—'}</td>
                  {v.widths.map((_, wi) => (
                    <td key={wi} className="px-2 py-1.5">
                      <input className="a-input !h-9 !w-28 !px-2" type="number" min={0} step={1000} value={s.prices[wi] ?? 0}
                        onChange={(e) => { const prices = [...s.prices]; while (prices.length < v.widths.length) prices.push(0); prices[wi] = Math.max(0, Number(e.target.value) || 0); updStone(si, { prices }); }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="a-btn-o" onClick={() => set({ widths: [...v.widths, (Math.max(0, ...v.widths) || 20) + 10], stones: v.stones.map((s) => ({ ...s, prices: [...s.prices, 0] })) })}>
            <Plus size={15} />Eni ustuni qo'shish
          </button>
          <span className="text-xs text-slate-500">Masalan, «≤ 30 sm» ustuni — eni 26–30 sm bo'lgan padakolnik uchun. Narx 0 bo'lsa saytda «kelishiladi» chiqadi.</span>
        </div>
      </div>

      <div>
        <div className="a-label">Toshlar va ranglar</div>
        <div className="space-y-2">
          {v.stones.map((s, si) => (
            <div key={s.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input className="a-input max-w-[180px]" placeholder="Nomi (o'zbekcha)" value={s.uz} onChange={(e) => updStone(si, { uz: e.target.value })} />
                <input className="a-input max-w-[180px]" placeholder="Nomi (ruscha)" value={s.ru} onChange={(e) => updStone(si, { ru: e.target.value })} />
                <button type="button" className="a-btn-danger ml-auto" title="Toshni o'chirish" onClick={() => set({ stones: v.stones.filter((_, j) => j !== si) })}><Trash2 size={14} /></button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {s.colors.map((c, ci) => {
                  const updC = (p: Partial<typeof c>) => updStone(si, { colors: s.colors.map((x, j) => (j === ci ? { ...x, ...p } : x)) });
                  return (
                    <div key={c.id} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                      <input type="color" className="h-8 w-9 cursor-pointer rounded border-0 bg-transparent p-0" value={c.hex} onChange={(e) => updC({ hex: e.target.value })} aria-label="Rang" />
                      <input className="a-input !h-8 !w-24 !px-2 !py-1" placeholder="Rang (uz)" value={c.uz} onChange={(e) => updC({ uz: e.target.value })} />
                      <input className="a-input !h-8 !w-24 !px-2 !py-1" placeholder="Rang (ru)" value={c.ru} onChange={(e) => updC({ ru: e.target.value })} />
                      <button type="button" className="px-1 text-slate-400 hover:text-red-600" title="Rangni o'chirish" onClick={() => updStone(si, { colors: s.colors.filter((_, j) => j !== ci) })}><Trash2 size={13} /></button>
                    </div>
                  );
                })}
                <button type="button" className="a-btn-o !py-1.5" onClick={() => updStone(si, { colors: [...s.colors, { id: nid('c'), uz: '', ru: '', hex: '#999999' }] })}><Plus size={14} />Rang</button>
              </div>
            </div>
          ))}
          <button type="button" className="a-btn-o" onClick={() => set({ stones: [...v.stones, { id: nid('s'), uz: '', ru: '', colors: [], prices: v.widths.map(() => 0) }] })}><Plus size={15} />Tosh qo'shish</button>
        </div>
      </div>

      <div>
        <div className="a-label">Qirra turlari (1 metr uchun qo'shimcha narx, 0 — narxga kiritilgan)</div>
        <div className="space-y-2">
          {v.edges.map((e, ei) => {
            const upd = (p: Partial<typeof e>) => set({ edges: v.edges.map((x, j) => (j === ei ? { ...x, ...p } : x)) });
            return (
              <div key={e.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2">
                <input className="a-input max-w-[160px]" placeholder="Nomi (o'zbekcha)" value={e.uz} onChange={(x) => upd({ uz: x.target.value })} />
                <input className="a-input max-w-[160px]" placeholder="Nomi (ruscha)" value={e.ru} onChange={(x) => upd({ ru: x.target.value })} />
                <input className="a-input w-32" type="number" min={0} step={1000} value={e.price} onChange={(x) => upd({ price: Math.max(0, Number(x.target.value) || 0) })} aria-label="Qo'shimcha narx" />
                <button type="button" className="a-btn-danger ml-auto" onClick={() => set({ edges: v.edges.filter((_, j) => j !== ei) })}><Trash2 size={14} /></button>
              </div>
            );
          })}
          <button type="button" className="a-btn-o" onClick={() => set({ edges: [...v.edges, { id: nid('e'), uz: '', ru: '', price: 0 }] })}><Plus size={15} />Qirra qo'shish</button>
        </div>
      </div>

      <Field label="Izoh (o'zbekcha)"><textarea className="a-input" rows={2} value={v.note_uz} onChange={(e) => set({ note_uz: e.target.value })} /></Field>
      <Field label="Izoh (ruscha)"><textarea className="a-input" rows={2} value={v.note_ru} onChange={(e) => set({ note_ru: e.target.value })} /></Field>
    </div>
  );
}
