// Yodgorlik konstruktori: toshni canvas'da chizish, tanlovlar va yozuvni tekshirish.
import type { DesignData, Lang } from '../lib/types';

export const DEFAULT_DESIGN: DesignData = {
  v: 1, name: '', born: '', died: '', text: '', stone: 'black', shape: 'arch', font: 'classic', color: 'gold', photo: false,
};

type Stone = DesignData['stone'];
export const STONES: Record<Stone, { uz: string; ru: string; base: [string, string, string]; light: boolean; swatch: string; edge: string }> = {
  black: { uz: 'Qora granit', ru: 'Чёрный гранит', base: ['#33363b', '#1a1b1e', '#0c0d0f'], light: false, swatch: '#1c1d20', edge: '#4a4e55' },
  grey: { uz: 'Kulrang granit', ru: 'Серый гранит', base: ['#9aa0a6', '#787e84', '#5c6268'], light: false, swatch: '#80868c', edge: '#b9bec3' },
  red: { uz: 'Qizil granit', ru: 'Красный гранит', base: ['#8f4f40', '#6c3427', '#4a2219'], light: false, swatch: '#73382b', edge: '#a8685a' },
  white: { uz: 'Oq marmar', ru: 'Белый мрамор', base: ['#fbfaf7', '#ecebe6', '#dbd8d0'], light: true, swatch: '#f1efe9', edge: '#ffffff' },
};
export const SHAPES: Record<DesignData['shape'], { uz: string; ru: string }> = {
  arch: { uz: 'Arka', ru: 'Арка' },
  rect: { uz: "To'g'ri", ru: 'Прямая' },
  wave: { uz: "To'lqin", ru: 'Волна' },
  slant: { uz: 'Qiya', ru: 'Косая' },
};
export const FONTS: Record<DesignData['font'], { uz: string; ru: string; css: string; weight: number; italic: boolean }> = {
  classic: { uz: 'Klassik', ru: 'Классика', css: '"Cormorant Garamond", Georgia, "Times New Roman", serif', weight: 700, italic: false },
  modern: { uz: 'Zamonaviy', ru: 'Современный', css: 'Manrope, "Segoe UI", Arial, sans-serif', weight: 700, italic: false },
  italic: { uz: 'Nafis', ru: 'Курсив', css: '"Cormorant Garamond", Georgia, "Times New Roman", serif', weight: 600, italic: true },
};
export const COLORS: Record<DesignData['color'], { uz: string; ru: string; swatch: string }> = {
  gold: { uz: 'Oltin', ru: 'Золото', swatch: 'linear-gradient(135deg,#f6e3a6,#c9a14e 55%,#8f6a22)' },
  silver: { uz: 'Kumush', ru: 'Серебро', swatch: 'linear-gradient(135deg,#ffffff,#c9d0d6 55%,#8d969e)' },
  dark: { uz: "To'q", ru: 'Тёмный', swatch: 'linear-gradient(135deg,#4a4e55,#1d1f23)' },
};
export const PRESETS: Record<Lang, string[]> = {
  uz: ["Ruhi shod boʻlsin", "Joylari jannatda boʻlsin", "Sizni hech qachon unutmaymiz", "Mehribon otamiz xotirasiga", "Mehribon onamiz xotirasiga", 'بسم الله الرحمن الرحيم'],
  ru: ['Помним, любим, скорбим', 'Светлая память', 'Вечная память', 'Любимому отцу', 'Любимой маме', 'بسم الله الرحمن الرحيم'],
};

/* ---------------- yozuvni tekshirish (xatolarni oldini olish) ---------------- */
export function designHints(d: DesignData, lang: Lang): string[] {
  const out: string[] = [];
  const all = [d.name, d.born, d.died, d.text].join(' ');
  for (const w of all.split(/\s+/)) {
    if (/[A-Za-z]/.test(w) && /[Ѐ-ӿ]/.test(w)) {
      out.push(lang === 'ru' ? `В слове «${w}» смешаны латиница и кириллица` : `«${w}» so'zida lotin va kirill harflari aralashgan`);
      break;
    }
  }
  const m = d.name.match(/\b(o['’`ʻʼ‘]?g['’`ʻʼ‘]?li|ugli|ogli)\b/i);
  if (m && !/^oʻgʻli$/i.test(m[1]) && !/^o['’]g['’]li$/i.test(m[1])) {
    out.push(lang === 'ru' ? `«${m[1]}» — правильно «oʻgʻli»` : `«${m[1]}» — to'g'risi «oʻgʻli»`);
  }
  if (/\s{2,}/.test(d.name) || /\s{2,}/.test(d.text.replace(/\n/g, ' '))) {
    out.push(lang === 'ru' ? 'Есть двойные пробелы' : "Ikki marta bo'sh joy bor");
  }
  const yb = Number(d.born.match(/(\d{4})\s*$/)?.[1] || 0), yd = Number(d.died.match(/(\d{4})\s*$/)?.[1] || 0);
  if (yb && yd && yb > yd) out.push(lang === 'ru' ? 'Год рождения больше года смерти' : "Tug'ilgan yil vafot yilidan katta");
  if (d.name && d.name === d.name.toLowerCase() && /[a-zа-яё]/i.test(d.name)) {
    out.push(lang === 'ru' ? 'Имя лучше писать с заглавной буквы' : 'Ism bosh harf bilan yozilsin');
  }
  return out;
}

/** Admin, ichki dastur va izoh uchun matn ko'rinishi */
export function designSummary(d: DesignData, lang: Lang = 'uz'): string {
  const L = (o: { uz: string; ru: string }) => o[lang] || o.uz;
  const dates = [d.born, d.died].filter(Boolean).join(' – ');
  return [
    lang === 'ru' ? '— Конструктор —' : '— Konstruktor —',
    d.name && `${lang === 'ru' ? 'Ф.И.О.' : 'F.I.Sh.'}: ${d.name}`,
    dates && `${lang === 'ru' ? 'Даты' : 'Sanalar'}: ${dates}`,
    d.text && `${lang === 'ru' ? 'Надпись' : 'Yozuv'}:\n${d.text}`,
    `${L(STONES[d.stone])} · ${L(SHAPES[d.shape])} · ${L(FONTS[d.font])} · ${L(COLORS[d.color])}${d.photo ? (lang === 'ru' ? ' · портрет' : ' · portret') : ''}`,
  ].filter(Boolean).join('\n');
}

/* ---------------- chizish ---------------- */
export const CW = 600, CH = 800;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const textureCache = new Map<string, HTMLCanvasElement>();
function texture(stone: Stone): HTMLCanvasElement {
  const hit = textureCache.get(stone);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const r = rng(stone.length * 7919 + 17);
  if (stone === 'white') {
    // marmar tomirlari
    g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = `rgba(120,118,112,${0.05 + r() * 0.08})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      let x = r() * 256, y = r() * 256;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        const nx = x + (r() - 0.3) * 120, ny = y + (r() - 0.5) * 90;
        g.quadraticCurveTo((x + nx) / 2 + (r() - 0.5) * 50, (y + ny) / 2 + (r() - 0.5) * 50, nx, ny);
        x = nx; y = ny;
      }
      g.stroke();
    }
  } else {
    // granit donachalari
    const light = stone === 'black' ? 'rgba(255,255,255,' : 'rgba(255,255,255,';
    const dark = 'rgba(0,0,0,';
    for (let i = 0; i < 2600; i++) {
      const x = r() * 256, y = r() * 256, s = r() < 0.92 ? 0.6 + r() * 0.9 : 1.4 + r() * 1.4;
      g.fillStyle = (r() < 0.55 ? light : dark) + (stone === 'black' ? 0.05 + r() * 0.14 : 0.06 + r() * 0.16) + ')';
      g.fillRect(x, y, s, s);
    }
  }
  textureCache.set(stone, c);
  return c;
}

function stonePath(ctx: CanvasRenderingContext2D, shape: DesignData['shape'], x: number, y: number, w: number, h: number) {
  const r = 10;
  ctx.beginPath();
  if (shape === 'arch') {
    const a = w * 0.32;
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + a);
    ctx.bezierCurveTo(x, y - a * 0.28, x + w, y - a * 0.28, x + w, y + a);
    ctx.lineTo(x + w, y + h);
  } else if (shape === 'wave') {
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.1);
    ctx.bezierCurveTo(x + w * 0.3, y - h * 0.06, x + w * 0.6, y + h * 0.16, x + w, y + h * 0.02);
    ctx.lineTo(x + w, y + h);
  } else if (shape === 'slant') {
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.14 + r);
    ctx.quadraticCurveTo(x, y + h * 0.14, x + r, y + h * 0.14 - r * 0.2);
    ctx.lineTo(x + w - r, y + r * 0.2);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
  } else {
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
  }
  ctx.closePath();
}

function topInset(shape: DesignData['shape'], w: number, h: number) {
  if (shape === 'arch') return w * 0.2;
  if (shape === 'wave') return h * 0.17;
  if (shape === 'slant') return h * 0.19;
  return h * 0.08;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { if (out.length) out.push(''); continue; }
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !line) line = t;
      else { out.push(line); line = w; }
    }
    if (line) out.push(line);
  }
  return out;
}

function inkFill(ctx: CanvasRenderingContext2D, color: DesignData['color'], light: boolean, y0: number, y1: number): string | CanvasGradient {
  if (color === 'gold') {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#f8e7ae'); g.addColorStop(0.45, '#d9b25b'); g.addColorStop(1, '#9a7128');
    return g;
  }
  if (color === 'silver') {
    if (light) return '#8d969e';
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bfc6cc');
    return g;
  }
  return light ? '#24272b' : '#0b0c0e';
}

/** Toshni chizadi (mantiqiy o'lcham 600×800). photo — tayyorlangan portret (kulrang). */
export function drawStone(ctx: CanvasRenderingContext2D, d: DesignData, photo: HTMLCanvasElement | null, lang: Lang) {
  const S = STONES[d.stone];
  ctx.clearRect(0, 0, CW, CH);
  // fon (rasm saqlanganda ham chiroyli chiqishi uchun)
  const bg = ctx.createLinearGradient(0, 0, 0, CH);
  bg.addColorStop(0, '#eef3f7'); bg.addColorStop(1, '#d9e2e8');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
  const glow = ctx.createRadialGradient(CW * 0.5, CH * 0.38, 40, CW * 0.5, CH * 0.38, CW * 0.75);
  glow.addColorStop(0, 'rgba(255,255,255,.85)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, CW, CH);

  const sx = 92, sw = CW - 184, sy = 70, sh = 560;
  // yer soyasi
  const sh0 = ctx.createRadialGradient(CW / 2, 744, 10, CW / 2, 744, 280);
  sh0.addColorStop(0, 'rgba(20,35,45,.28)'); sh0.addColorStop(1, 'rgba(20,35,45,0)');
  ctx.fillStyle = sh0; ctx.beginPath(); ctx.ellipse(CW / 2, 744, 280, 26, 0, 0, Math.PI * 2); ctx.fill();

  // postament
  const px = sx - 46, pw = sw + 92, py = sy + sh, ph = 64;
  ctx.fillStyle = S.base[2]; ctx.fillRect(px, py + 12, pw, ph - 12);
  ctx.fillStyle = S.base[1]; ctx.fillRect(px, py, pw, 14);
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  ctx.globalAlpha = 0.9; ctx.fillStyle = ctx.createPattern(texture(d.stone), 'repeat') || S.base[1]; ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(px, py, pw, 2);

  // tosh tanasi
  ctx.save();
  stonePath(ctx, d.shape, sx, sy, sw, sh);
  const body = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  body.addColorStop(0, S.base[0]); body.addColorStop(0.55, S.base[1]); body.addColorStop(1, S.base[2]);
  ctx.fillStyle = body; ctx.fill();
  ctx.clip();
  ctx.fillStyle = ctx.createPattern(texture(d.stone), 'repeat') || 'transparent';
  ctx.fillRect(sx, sy - 40, sw, sh + 40);
  // sayqal yaltirashi
  const gloss = ctx.createLinearGradient(sx, sy, sx + sw * 0.9, sy + sh * 0.7);
  gloss.addColorStop(0, `rgba(255,255,255,${S.light ? 0.5 : 0.2})`);
  gloss.addColorStop(0.32, 'rgba(255,255,255,0.04)');
  gloss.addColorStop(0.33, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss; ctx.fillRect(sx, sy - 40, sw, sh + 40);
  ctx.restore();
  // qirra
  ctx.save();
  stonePath(ctx, d.shape, sx + 1, sy + 1, sw - 2, sh - 2);
  ctx.strokeStyle = S.light ? 'rgba(160,155,145,.55)' : S.edge; ctx.globalAlpha = S.light ? 1 : 0.55; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();

  // ---- yozuv ----
  const F = FONTS[d.font];
  const font = (px2: number, w = F.weight) => `${F.italic ? 'italic ' : ''}${w} ${px2}px ${F.css}`;
  const pad = 40;
  const maxW = sw - pad * 2;
  const top = sy + topInset(d.shape, sw, sh) + 14;
  const bottom = sy + sh - 34;
  const name = d.name.trim() || (lang === 'ru' ? 'Имя Фамилия' : 'Ism Familiya');
  const dates = [d.born.trim(), d.died.trim()].filter(Boolean).join(' – ') || '1950 – 2026';
  const epi = d.text.trim();
  const placeholder = !d.name.trim();

  let k = 1;
  type Block = { lines: string[]; size: number; gap: number; weight?: number };
  let blocks: Block[] = [];
  let photoH = 0;
  for (let iter = 0; iter < 12; iter++) {
    photoH = photo ? Math.round(150 * k) : 0;
    const nS = Math.round(40 * k), dS = Math.round(27 * k), eS = Math.round(23 * k);
    ctx.font = font(nS); const nl = wrap(ctx, name, maxW).slice(0, 3);
    ctx.font = font(dS, Math.min(F.weight, 600)); const dl = wrap(ctx, dates, maxW).slice(0, 2);
    ctx.font = font(eS, Math.min(F.weight, 600)); const el = epi ? wrap(ctx, epi, maxW).slice(0, 7) : [];
    blocks = [
      { lines: nl, size: nS, gap: Math.round(16 * k) },
      { lines: dl, size: dS, gap: el.length ? Math.round(26 * k) : 0, weight: Math.min(F.weight, 600) },
    ];
    if (el.length) blocks.push({ lines: el, size: eS, gap: 0, weight: Math.min(F.weight, 600) });
    const total = (photoH ? photoH + 22 * k : 0) + blocks.reduce((a, b) => a + b.lines.length * b.size * 1.22 + b.gap, 0);
    if (total <= bottom - top || k < 0.5) break;
    k *= 0.92;
  }
  const total = (photoH ? photoH + 22 * k : 0) + blocks.reduce((a, b) => a + b.lines.length * b.size * 1.22 + b.gap, 0);
  let y = top + Math.max(0, (bottom - top - total) * (photo ? 0.35 : 0.42));

  // portret
  if (photo && photoH) {
    const ow = photoH * 0.78, cx = CW / 2, cy = y + photoH / 2;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, ow / 2, photoH / 2, 0, 0, Math.PI * 2); ctx.clip();
    const ar = photo.width / photo.height, tw = ow, th = photoH;
    let dw = tw, dh = tw / ar; if (dh < th) { dh = th; dw = th * ar; }
    ctx.globalAlpha = S.light ? 0.92 : 0.95;
    ctx.drawImage(photo, cx - dw / 2, cy - dh / 2, dw, dh);
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, cy, ow / 2 + 3, photoH / 2 + 3, 0, 0, Math.PI * 2);
    ctx.strokeStyle = inkFill(ctx, d.color, S.light, cy - photoH / 2, cy + photoH / 2); ctx.lineWidth = 3; ctx.stroke();
    y += photoH + 22 * k;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = placeholder ? 0.45 : 1;
  for (const b of blocks) {
    ctx.font = font(b.size, b.weight);
    for (const ln of b.lines) {
      const by = y + b.size;
      // o'yilgan (gravirovka) ko'rinishi: ichki soya + rang
      ctx.fillStyle = S.light ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.65)';
      ctx.fillText(ln, CW / 2, by + 1.5, maxW + 8);
      if (S.light) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillText(ln, CW / 2, by - 1, maxW + 8); }
      ctx.fillStyle = inkFill(ctx, d.color, S.light, by - b.size, by);
      ctx.fillText(ln, CW / 2, by, maxW + 8);
      y += b.size * 1.22;
    }
    // ism ostidagi nozik chiziq
    if (b === blocks[0]) {
      ctx.globalAlpha = (placeholder ? 0.45 : 1) * 0.7;
      ctx.fillStyle = inkFill(ctx, d.color, S.light, y, y + 4);
      ctx.fillRect(CW / 2 - 46 * k, y + b.gap * 0.3, 92 * k, 2);
      ctx.globalAlpha = placeholder ? 0.45 : 1;
    }
    y += b.gap;
  }
  ctx.globalAlpha = 1;
}

/** Portretni tayyorlash: kesish, kichraytirish va gravirovka kabi kulrang qilish */
export async function preparePhoto(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url;
    });
    const max = 520, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0, c.width, c.height);
    const px = g.getImageData(0, 0, c.width, c.height), a = px.data;
    for (let i = 0; i < a.length; i += 4) {
      let v = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
      v = Math.max(0, Math.min(255, (v - 128) * 1.18 + 132));
      a[i] = a[i + 1] = a[i + 2] = v;
    }
    g.putImageData(px, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function canvasToBlob(c: HTMLCanvasElement, type = 'image/jpeg', q = 0.9): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), type, q));
}

let fontsAsked = false;
/** Konstruktor shriftlari (faqat kerak bo'lganda yuklanadi) */
export function loadDesignerFonts(): Promise<void> {
  if (!fontsAsked && !document.querySelector('link[data-designer-fonts]')) {
    fontsAsked = true;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Manrope:wght@600;700&display=swap';
    l.setAttribute('data-designer-fonts', '1');
    document.head.appendChild(l);
  }
  const f = document.fonts;
  if (!f || !f.load) return Promise.resolve();
  return Promise.all([
    f.load('700 40px "Cormorant Garamond"'), f.load('italic 600 40px "Cormorant Garamond"'), f.load('700 40px Manrope'),
  ]).then(() => undefined).catch(() => undefined);
}
