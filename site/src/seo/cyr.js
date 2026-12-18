// O'zbekcha kirill versiyasi (/uz-cyrl/...): lotin matndan avtomatik transliteratsiya + istisnolar lug'ati.
// Shu faylni ham prerender (Node, scripts/prerender.mjs), ham sayt (React) ishlatadi — natija bir xil chiqadi.
// Xodimlar faqat lotin matnni tahrirlaydi, kirill o'zi yangilanadi.
// Oddiy JavaScript: Node uni yig'ishsiz o'qiy oladi (turlari cyr.d.ts da).

export const CYR_PREFIX = '/uz-cyrl';

/**
 * Kirill varianti bor sahifalar (router yo'li, boshidagi "/"siz). Qolgan sahifalarga kirill sahifadan
 * bosilsa — lotin sahifa ochiladi. Ro'yxat foydalanuvchi bilan kelishilgan (5-bosqich, 8 ta sahifa).
 */
export const CYR_ROUTES = ['', 'katalog', 'katalog/granit', 'shartlar', 'portret', 'uzoqdan-buyurtma', 'jizzax', 'dostlik'];

const norm = (p) => String(p || '').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
/** router yo'li (/katalog, katalog/granit/) kirill variantiga egami */
export const isCyrRoute = (p) => CYR_ROUTES.includes(norm(p));
/** manzil /uz-cyrl bilan boshlanadimi */
export const isCyrPath = (p) => /^\/uz-cyrl(\/|$)/.test(String(p || ''));
/** /uz-cyrl/katalog -> /katalog */
export const stripCyr = (p) => String(p || '').replace(/^\/uz-cyrl(?=\/|$)/, '') || '/';
/** /katalog -> /uz-cyrl/katalog, / -> /uz-cyrl/ */
export const cyrHref = (p) => CYR_PREFIX + '/' + norm(p);

/**
 * Istisnolar: kichik harfdagi lotin o'zak -> kirill. So'zning boshi shu o'zak bo'lsa, qolgan qismi (qo'shimcha)
 * odatdagi qoida bilan o'giriladi: kalkulyatorda -> калькулятор + да.
 * Rus tilidan kirgan so'zlar rus imlosida (ь, ц), Uzbekistan kirill imlosidagidek.
 */
const DICT = {
  kalkulyator: 'калькулятор', model: 'модель', padakolnik: 'подоконник',
  yanvar: 'январь', fevral: 'февраль', aprel: 'апрель', iyun: 'июнь', iyul: 'июль',
  sentabr: 'сентябрь', oktabr: 'октябрь', noyabr: 'ноябрь', dekabr: 'декабрь',
  sement: 'цемент', aksiya: 'акция', stansiya: 'станция', kompyuter: 'компьютер',
};
/** O'zgarmaydigan so'zlar (brend va xizmat nomlari — foydalanuvchi tanlovi: lotincha qoladi). MARMAR — alohida (katta harfda). */
const KEEP = new Set(['telegram', 'click', 'payme', 'instagram', 'google', 'yandex', 'whatsapp', 'youtube', 'facebook', 'sms']);

const APOS = "ʻʼ'‘’`";
const VOW = 'aeiouAEIOUаеёиоуўэюяАЕЁИОУЎЭЮЯ';
const ONE = { a: 'а', b: 'б', c: 'с', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з' };
const up = (s) => s.toUpperCase();

/** bitta so'zni (faqat lotin harflari va tutuq belgilari) qoida bo'yicha o'girish */
function rule(w) {
  let out = '';
  const allCaps = w.length > 1 && w === up(w);
  for (let i = 0; i < w.length; i++) {
    const c = w[i], n = w[i + 1] || '', lc = c.toLowerCase(), ln = n.toLowerCase();
    const isUp = c !== lc;
    const cap = (s) => (isUp ? (allCaps ? up(s) : s[0].toUpperCase() + s.slice(1)) : s);
    if ((lc === 'o' || lc === 'g') && n && APOS.includes(n)) { out += cap(lc === 'o' ? 'ў' : 'ғ'); i++; continue; }
    if (APOS.includes(c)) {
      // s'h, c'h — ajratuvchi belgi (Is'hoq -> Исҳоқ): kirillda kerak emas
      if (i > 0 && 'sc'.includes(w[i - 1].toLowerCase()) && ln === 'h') continue;
      out += i > 0 && i < w.length - 1 ? 'ъ' : c; continue; // tutuq belgisi (taʼmir -> таъмир)
    }
    if (lc === 's' && ln === 'h') { out += cap('ш'); i++; continue; }
    if (lc === 'c' && ln === 'h') { out += cap('ч'); i++; continue; }
    if (lc === 'y' && 'oaue'.includes(ln) && ln && !(ln === 'o' && APOS.includes(w[i + 2] || ''))) {
      // ("yo'l" -> йўл: yo' — й + ў)
      // yo/ya/yu/ye -> ё/я/ю/е (unlidan keyin "y" yolg'iz bo'lsa ham shu qoida: tayyor -> тайёр)
      out += cap({ o: 'ё', a: 'я', u: 'ю', e: 'е' }[ln]); i++; continue;
    }
    if (lc === 'e') {
      const prev = i > 0 ? w[i - 1] : '';
      out += cap(!prev || VOW.includes(prev) || APOS.includes(prev) ? 'э' : 'е'); continue;
    }
    out += ONE[lc] ? cap(ONE[lc]) : c;
  }
  return out;
}

function word(w) {
  const lw = w.toLowerCase();
  if (w === 'MARMAR' || KEEP.has(lw)) return w;
  // brend + o'zbekcha qo'shimcha: Telegramda -> Telegramда
  for (const k of KEEP) if (k.length >= 5 && lw.startsWith(k) && lw.length > k.length) return w.slice(0, k.length) + rule(w.slice(k.length));
  for (const k in DICT) {
    if (lw.startsWith(k)) {
      const rest = w.length > k.length ? rule(w.slice(k.length)) : '';
      // o'zbek kirill imlosida oxiridagi "ь" qo'shimcha oldidan tushadi: октябрь -> октябрда, модель -> моделлар
      const base = rest && DICT[k].endsWith('ь') ? DICT[k].slice(0, -1) : DICT[k];
      const head = w === up(w) && w.length > 1 ? up(base) : w[0] !== w[0].toLowerCase() ? base[0].toUpperCase() + base.slice(1) : base;
      return head + rest;
    }
  }
  return rule(w);
}

// o'girilmaydigan bo'laklar: havolalar, e-pochta, domen, @username, HTML belgilari (&amp;)
const PROTECT = /(https?:\/\/[^\s<>"]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|@[A-Za-z0-9_]+|\b[\w-]+(?:\.[a-z]{2,})+\b|&[a-zA-Z]+;|&#\d+;)/;
// so'z oxiridagi ʻ (yorugʻ, bogʻ) ham so'zga qo'shiladi; oddiy ' va ’ esa oxirida — qo'shtirnoq bo'lishi mumkin, qo'shilmaydi
const WORD = /[A-Za-z](?:[A-Za-zʻʼ'‘’`]*[A-Za-z])?(?:(?<=[oOgG])[ʻ‘])?/g;

/** Lotin yozuvidagi o'zbekcha matnni kirillga o'giradi (kirill va boshqa belgilar o'zgarmaydi) */
export function cyr(text) {
  const s = String(text ?? '');
  if (!/[A-Za-z]/.test(s)) return s;
  return s.split(PROTECT).map((part, i) => (i % 2 ? part : part.replace(WORD, word))).join('');
}
