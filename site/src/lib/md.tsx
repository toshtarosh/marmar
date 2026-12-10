import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

// Sahifa va maqolalar uchun juda sodda Markdown:
//   ## Sarlavha, ### Kichik sarlavha, "- " ro'yxat, "1. " raqamli ro'yxat,
//   **qalin**, [havola](/manzil yoki https://...). Bo'sh qator — yangi xatboshi.
// HTML ishlatilmaydi (xavfsiz: matn faqat React elementlariga aylanadi).

function inline(s: string, key = ''): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1]) out.push(<strong key={key + i++}>{m[1]}</strong>);
    else {
      const href = m[3];
      if (href.startsWith('/')) out.push(<Link key={key + i++} to={href} className="n-acc font-semibold underline">{m[2]}</Link>);
      else if (/^(https?:|tel:|mailto:)/.test(href)) out.push(<a key={key + i++} href={href} target="_blank" rel="noopener noreferrer" className="n-acc font-semibold underline">{m[2]}</a>);
      else out.push(m[2]);
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

const INK = { color: 'var(--ink, #13212b)' };

type Blk = { t: 'h2' | 'h3' | 'p' | 'ul' | 'ol'; lines: string[] };

/** Qatorma-qator: sarlavha, ro'yxat va xatboshilarga ajratadi */
export function mdBlocks(text: string): Blk[] {
  const out: Blk[] = [];
  let cur: Blk | null = null;
  for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
    const l = raw.trim();
    if (!l) { cur = null; continue; }
    if (l.startsWith('### ')) { out.push({ t: 'h3', lines: [l.slice(4)] }); cur = null; continue; }
    if (l.startsWith('## ')) { out.push({ t: 'h2', lines: [l.slice(3)] }); cur = null; continue; }
    const ul = /^[-•]\s+/.test(l); const ol = /^\d+[.)]\s+/.test(l);
    const t: Blk['t'] = ul ? 'ul' : ol ? 'ol' : 'p';
    const txt = ul ? l.replace(/^[-•]\s+/, '') : ol ? l.replace(/^\d+[.)]\s+/, '') : l;
    if (cur && cur.t === t) cur.lines.push(txt); else { cur = { t, lines: [txt] }; out.push(cur); }
  }
  return out;
}

export function Md({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {mdBlocks(text).map((b, bi) => {
        if (b.t === 'h2') return <h2 key={bi} className="font-display mt-8 text-2xl font-semibold" style={INK}>{inline(b.lines[0], `h${bi}`)}</h2>;
        if (b.t === 'h3') return <h3 key={bi} className="mt-6 text-lg font-semibold" style={INK}>{inline(b.lines[0], `h${bi}`)}</h3>;
        if (b.t === 'ul') return <ul key={bi} className="mt-3 space-y-1.5 pl-5" style={{ listStyle: 'disc' }}>{b.lines.map((l, li) => <li key={li}>{inline(l, `${bi}-${li}`)}</li>)}</ul>;
        if (b.t === 'ol') return <ol key={bi} className="mt-3 space-y-2 pl-5" style={{ listStyle: 'decimal' }}>{b.lines.map((l, li) => <li key={li}>{inline(l, `${bi}-${li}`)}</li>)}</ol>;
        return <p key={bi} className="mt-3 leading-relaxed">{b.lines.map((l, li) => <Fragment key={li}>{li > 0 && <br />}{inline(l, `${bi}-${li}`)}</Fragment>)}</p>;
      })}
    </div>
  );
}

/** "## Savol" + javob ko'rinishidagi matnni savol-javoblarga ajratadi */
export function faqItems(text: string): { q: string; a: string }[] {
  return String(text || '').replace(/\r/g, '').split(/^##\s+/m).map((s) => s.trim()).filter(Boolean).map((s) => {
    const nl = s.indexOf('\n');
    return nl < 0 ? { q: s, a: '' } : { q: s.slice(0, nl).trim(), a: s.slice(nl + 1).trim() };
  }).filter((x) => x.q);
}

/** Matndan oddiy izoh (meta description uchun): belgilarsiz, 160 belgigacha */
export function plainText(text: string, max = 160): string {
  const s = String(text || '').replace(/^#+\s+/gm, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
