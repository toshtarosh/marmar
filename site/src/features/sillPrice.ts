// Padakolnik (deraza tokchasi) narxini hisoblash — sayt, ilova va admin uchun umumiy.
// Narx: 1 metr uzunlik narxi (tosh + eni bosqichi) + qirra uchun qo'shimcha (1 m) → × uzunlik (m) × soni.
import type { Lang, SillData, SillRow, SillSettings, SillStone } from '../lib/types';

/** eni (sm) qaysi bosqichga tushadi; widths dan keng bo'lsa -1 */
export function widthBand(widths: number[], w: number): number {
  const sorted = widths.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  for (const [x, i] of sorted) if (w <= x) return i;
  return -1;
}

/** 1 metr narxi; noma'lum bo'lsa 0 */
export function perMeter(s: SillSettings, stone: SillStone | undefined, w: number): number {
  if (!stone || !(w > 0)) return 0;
  const i = widthBand(s.widths, w);
  return i < 0 ? 0 : Math.max(0, Number(stone.prices[i]) || 0);
}

const round1000 = (n: number) => Math.round(n / 1000) * 1000;

/** bitta qator (bir xil o'lchamdagi padakolniklar) narxi; narx noma'lum bo'lsa null */
export function rowPrice(s: SillSettings, d: Pick<SillData, 'stone' | 'edge'>, r: SillRow): { one: number; sum: number } | null {
  const stone = s.stones.find((x) => x.id === d.stone);
  const pm = perMeter(s, stone, r.w);
  if (!pm || !(r.l > 0) || !(r.q > 0)) return null;
  const edge = s.edges.find((x) => x.id === d.edge);
  const one = round1000((pm + Math.max(0, Number(edge?.price) || 0)) * (r.l / 100));
  return { one, sum: one * r.q };
}

export function sillTotal(s: SillSettings, d: SillData): { total: number; known: boolean; meters: number; pieces: number } {
  let total = 0; let known = true; let meters = 0; let pieces = 0;
  for (const r of d.rows) {
    if (!(r.l > 0 && r.w > 0 && r.q > 0)) continue;
    meters += (r.l / 100) * r.q; pieces += r.q;
    const p = rowPrice(s, d, r);
    if (p) total += p.sum; else known = false;
  }
  return { total, known: known && total > 0, meters: Math.round(meters * 100) / 100, pieces };
}

const fmtN = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

/** buyurtma izohi va admin uchun qisqa matn */
export function sillSummary(d: SillData, lang: Lang): string {
  const ru = lang === 'ru';
  const head = [ru ? 'Подоконник' : 'Padakolnik', [d.stone_name, d.color_name && d.color_name.toLowerCase()].filter(Boolean).join(', '),
    d.edge_name && (ru ? `кромка: ${d.edge_name.toLowerCase()}` : `qirra: ${d.edge_name.toLowerCase()}`)].filter(Boolean).join(' · ');
  const rows = d.rows.filter((r) => r.l > 0 && r.w > 0 && r.q > 0)
    .map((r, i) => `${i + 1}) ${fmtN(r.l)} × ${fmtN(r.w)} ${ru ? 'см' : 'sm'} — ${r.q} ${ru ? 'шт' : 'dona'}`);
  return [head, ...rows].join('\n');
}

export const sizeText = (r: SillRow, lang: Lang) => `${fmtN(r.l)} × ${fmtN(r.w)} ${lang === 'ru' ? 'см' : 'sm'}`;
