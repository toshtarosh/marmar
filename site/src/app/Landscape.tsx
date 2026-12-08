import { useEffect, useMemo, useRef } from 'react';
import type { Season } from './season';

/**
 * Tabiat manzarasi: osmon, bulutlar, tog'lar, maysazor/qor va daraxtlar.
 * Ranglar va zarrachalar (qor, gulbarg, barg) faslga qarab o'zgaradi.
 */
const P: Record<Season, {
  sky: [string, string]; sun: string; far: string; mid: string; near: string; caps: boolean;
  hill1: string; hill2: string; tree: string; crown: string; crown2: string;
}> = {
  spring: { sky: ['#8fcdf0', '#e8f6fb'], sun: '#fff3c4', far: '#b7c9d8', mid: '#8fa6b6', near: '#748b99', caps: true, hill1: '#9fd27f', hill2: '#6fb556', tree: '#6b4f3a', crown: '#f6c1d2', crown2: '#8ccf72' },
  summer: { sky: ['#5fb3ea', '#d9f0fb'], sun: '#ffe680', far: '#a9bccb', mid: '#7f97a8', near: '#62788a', caps: false, hill1: '#7cc163', hill2: '#4f9a3f', tree: '#5a4331', crown: '#3f8f3a', crown2: '#5fae4e' },
  autumn: { sky: ['#a9c7df', '#f3ead9'], sun: '#ffd79a', far: '#bdb7ad', mid: '#9a8f83', near: '#7d7064', caps: false, hill1: '#d8b56a', hill2: '#b98a3e', tree: '#5b4030', crown: '#e08a3a', crown2: '#c9562e' },
  winter: { sky: ['#a9c8e2', '#eef4f8'], sun: '#fdfbf2', far: '#c3d0dc', mid: '#9fb0c0', near: '#7f91a2', caps: true, hill1: '#f4f8fb', hill2: '#e4edf3', tree: '#4b3a2e', crown: '#2f6b4f', crown2: '#3f7d5f' },
};

export default function Landscape({ season, className, particles = true }: { season: Season; className?: string; particles?: boolean }) {
  const c = P[season];
  const id = `ls-${season}`;
  const dots = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    left: (i * 61) % 100,
    delay: -((i * 1.7) % 9),
    dur: 7 + ((i * 3) % 6),
    size: season === 'winter' ? 3 + (i % 3) : 6 + (i % 4),
  })), [season]);

  const ref = useRef<HTMLDivElement>(null);
  // ko'rinmay qolganda bulut, qor va qushlar harakati to'xtaydi — telefon kam qiziydi, sahifa silliq aylanadi
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.removeAttribute('data-off'); else el.setAttribute('data-off', ''); });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`n-scene ${className || ''}`} aria-hidden="true">
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.sky[0]} /><stop offset="1" stopColor={c.sky[1]} />
          </linearGradient>
          <radialGradient id={`${id}-sun`}>
            <stop offset="0" stopColor={c.sun} /><stop offset=".55" stopColor={c.sun} stopOpacity=".9" /><stop offset="1" stopColor={c.sun} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-near`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.near} /><stop offset="1" stopColor={c.mid} />
          </linearGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#${id}-sky)`} />
        <circle cx="318" cy="62" r="46" fill={`url(#${id}-sun)`} />
        <circle cx="318" cy="62" r="17" fill={c.sun} />

        {/* bulutlar */}
        <g className="n-cloud n-cloud-a" fill="#fff" opacity=".92">
          <ellipse cx="70" cy="56" rx="34" ry="12" /><ellipse cx="92" cy="48" rx="22" ry="14" /><ellipse cx="54" cy="50" rx="16" ry="10" />
        </g>
        <g className="n-cloud n-cloud-b" fill="#fff" opacity=".8">
          <ellipse cx="236" cy="34" rx="28" ry="9" /><ellipse cx="252" cy="28" rx="17" ry="11" />
        </g>

        {/* tog'lar */}
        <path d="M0 150 L48 108 L86 128 L132 86 L176 122 L214 98 L262 132 L310 92 L356 118 L400 100 V200 H0Z" fill={c.far} />
        <path d="M0 170 L40 138 L78 156 L128 112 L170 150 L222 120 L270 156 L320 124 L362 146 L400 132 V210 H0Z" fill={c.mid} />
        {c.caps && (
          <g fill="#fff" opacity=".95">
            <path d="M128 112 L116 123 L124 121 L130 126 L136 120 L142 124Z" />
            <path d="M222 120 L212 129 L219 128 L225 132 L230 127 L235 130Z" />
            <path d="M320 124 L310 132 L317 131 L322 135 L327 130 L333 133Z" />
          </g>
        )}
        <path d="M0 188 L56 160 L104 176 L160 150 L214 172 L276 152 L336 174 L400 158 V230 H0Z" fill={`url(#${id}-near)`} />

        {/* maysazor / qor bilan qoplangan tepaliklar */}
        <path d="M0 206 C70 184 130 196 200 204 C270 212 330 192 400 198 V260 H0Z" fill={c.hill1} />
        <path d="M0 230 C90 212 170 226 240 232 C310 238 360 222 400 226 V260 H0Z" fill={c.hill2} />

        {/* daraxtlar */}
        {[[52, 206, 1], [76, 211, .8], [330, 204, 1.05], [356, 209, .75]].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            {season === 'winter' ? (
              <>
                <rect x="-1.5" y="-4" width="3" height="8" fill={c.tree} />
                <path d="M0 -34 L-11 -12 L-6 -12 L-14 2 L14 2 L6 -12 L11 -12Z" fill={c.crown} />
                <path d="M0 -34 L-5 -24 L5 -24Z M-6 -14 L6 -14 L3 -18 L-3 -18Z" fill="#fff" opacity=".9" />
              </>
            ) : (
              <>
                <rect x="-1.5" y="-10" width="3" height="14" fill={c.tree} />
                <circle cx="0" cy="-18" r="11" fill={i % 2 ? c.crown2 : c.crown} />
                <circle cx="-7" cy="-12" r="7" fill={i % 2 ? c.crown : c.crown2} />
                <circle cx="7" cy="-13" r="8" fill={i % 2 ? c.crown2 : c.crown} />
              </>
            )}
          </g>
        ))}

        {/* qushlar (yoz va bahor) */}
        {(season === 'summer' || season === 'spring') && (
          <g className="n-birds" fill="none" stroke="#3b4a56" strokeWidth="1.4" strokeLinecap="round" opacity=".55">
            <path d="M214 104 q4 -4 8 0 q4 -4 8 0" /><path d="M236 94 q3 -3 6 0 q3 -3 6 0" />
          </g>
        )}
      </svg>

      {particles && (
        <div className={`n-particles n-p-${season}`}>
          {dots.map((d, i) => (
            <span key={i} style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s`, width: d.size, height: d.size }} />
          ))}
        </div>
      )}
    </div>
  );
}
