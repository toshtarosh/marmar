export type Lang = 'uz' | 'ru';

export type AdminRole = 'super_admin' | 'content_manager' | 'order_manager' | 'analytics_viewer';
export type Perm = 'content' | 'products' | 'orders' | 'analytics' | 'settings' | 'users' | 'audit';

export const ROLE_PERMS: Record<AdminRole, Perm[]> = {
  super_admin: ['content', 'products', 'orders', 'analytics', 'settings', 'users', 'audit'],
  content_manager: ['content', 'products'],
  order_manager: ['orders'],
  analytics_viewer: ['analytics'],
};

export const ROLE_LABEL: Record<AdminRole, string> = {
  super_admin: 'Super admin',
  content_manager: 'Kontent menejer',
  order_manager: 'Buyurtmalar menejeri',
  analytics_viewer: 'Statistika kuzatuvchisi',
};

export interface AdminUser {
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  active: boolean;
  created_at: string;
}

export interface SiteSettings {
  site_name: string;
  logo: string;
  favicon: string;
  phones: string[];
  telegram: string;
  instagram: string;
  address_uz: string;
  address_ru: string;
  hours_uz: string;
  hours_ru: string;
  map_link: string;
  map_embed: string;
  languages: Lang[];
  default_lang: Lang;
  currency: string;
  /** keywords — kalit so'zlar vergul bilan (meta keywords: Yandex hisobga oladi, saytda ko'rinmaydi) */
  seo: { title_uz: string; title_ru: string; desc_uz: string; desc_ru: string; keywords: string };
  maintenance: boolean;
  maintenance_uz: string;
  maintenance_ru: string;
  /** metrika_id — Yandex Metrika hisoblagich raqami (bo'sh bo'lsa o'chiq); webvisor — seanslarni yozib olish;
   *  ga4_id — Google Analytics 4 (G-...); gtm_id — Google Tag Manager (GTM-...). GTM kiritilsa GA4 GTM ichida sozlanadi. */
  analytics: { enabled: boolean; retention_days: number; metrika_id: string; webvisor: boolean; ga4_id: string; gtm_id: string };
  notifications: { sound: boolean; browser: boolean };
  privacy: { cookie_banner: boolean; policy_uz: string; policy_ru: string };
  sms_login: boolean;
  /** o'zbekcha kirill yozuvidagi sahifalar (/uz-cyrl/...): bosh sahifa, katalog va boshqa 7 ta sahifa (src/seo/cyr.js) */
  cyrillic: boolean;
  calc: CalcSettings;
  sill: SillSettings;
  branches: Branch[];
}

/** Ustaxona filiallari (manzil, telefon, xarita) — sayt, ilova va ichki dastur uchun */
export interface Branch {
  id: string; name_uz: string; name_ru: string; address_uz: string; address_ru: string;
  phone: string; hours_uz: string; hours_ru: string; map_link: string; lat: number | null; lng: number | null;
}

/** Narx kalkulyatori: asosiy narx katalogdagi mahsulotdan, qo'shimchalar shu yerdan */
export interface CalcExtra { id: string; uz: string; ru: string; price: number; on: boolean; max: number }
export interface CalcSettings { enabled: boolean; extras: CalcExtra[]; note_uz: string; note_ru: string }

export const DEFAULT_CALC: CalcSettings = {
  enabled: true,
  extras: [
    { id: 'vase', uz: 'Gul tuvak (vaza)', ru: 'Ваза для цветов', price: 200000, on: true, max: 4 },
    { id: 'box', uz: 'Yashik (plita)', ru: 'Плита (ящик)', price: 300000, on: true, max: 2 },
    { id: 'portrait', uz: 'Portret gravirovkasi', ru: 'Гравировка портрета', price: 0, on: true, max: 2 },
    { id: 'install', uz: "O'rnatish", ru: 'Установка', price: 150000, on: true, max: 1 },
  ],
  note_uz: "Narx taxminiy. Aniq narxni o'lcham, tosh va ish hajmini kelishgach usta aytadi.",
  note_ru: 'Цена ориентировочная. Точную стоимость мастер назовёт после согласования размеров и работ.',
};

/** Padakolnik (deraza tokchasi): narx 1 metr uzunlik uchun, eniga qarab (widths[i] sm gacha → prices[i]) */
export interface SillColor { id: string; uz: string; ru: string; hex: string }
export interface SillStone { id: string; uz: string; ru: string; colors: SillColor[]; prices: number[] }
export interface SillEdge { id: string; uz: string; ru: string; price: number }
export interface SillSettings { enabled: boolean; widths: number[]; stones: SillStone[]; edges: SillEdge[]; note_uz: string; note_ru: string }
export interface SillRow { l: number; w: number; q: number }
/** Mijoz tanlagan padakolnik (buyurtmaga biriktiriladi) */
export interface SillData {
  stone: string; stone_name: string; color: string; color_name: string; edge: string; edge_name: string;
  est?: number | null; rows: SillRow[];
}

export const DEFAULT_SILL: SillSettings = {
  enabled: true,
  widths: [20, 25, 30, 35, 40, 50],
  stones: [
    { id: 'granit', uz: 'Granit', ru: 'Гранит', prices: [0, 0, 0, 0, 0, 0], colors: [
      { id: 'qora', uz: 'Qora', ru: 'Чёрный', hex: '#1f2124' },
      { id: 'kulrang', uz: 'Kulrang', ru: 'Серый', hex: '#8e9296' },
      { id: 'qizil', uz: 'Qizil', ru: 'Красный', hex: '#8c3d33' },
    ] },
    { id: 'marmar', uz: 'Marmar', ru: 'Мрамор', prices: [0, 0, 0, 0, 0, 0], colors: [
      { id: 'oq', uz: 'Oq', ru: 'Белый', hex: '#efede7' },
      { id: 'kulrang', uz: 'Kulrang', ru: 'Серый', hex: '#c2c4c4' },
      { id: 'bej', uz: 'Bej', ru: 'Бежевый', hex: '#dcc9a6' },
    ] },
    { id: 'zarband', uz: 'Zarband', ru: 'Зарбанд', prices: [0, 0, 0, 0, 0, 0], colors: [
      { id: 'oq', uz: 'Oq', ru: 'Белый', hex: '#ece6d8' },
      { id: 'sargish', uz: "Sarg'ish", ru: 'Желтоватый', hex: '#e2cf9c' },
      { id: 'kulrang', uz: 'Kulrang', ru: 'Серый', hex: '#b5b3aa' },
    ] },
  ],
  edges: [
    { id: 'tugri', uz: "To'g'ri", ru: 'Прямая', price: 0 },
    { id: 'yumaloq', uz: 'Yumaloq', ru: 'Закруглённая', price: 0 },
    { id: 'faska', uz: 'Faska (qiya)', ru: 'Фаска', price: 0 },
  ],
  note_uz: "Narx taxminiy: 1 metr narxi toshga va eniga qarab. Aniq narxni usta o'lchamlarni ko'rgach aytadi.",
  note_ru: 'Цена ориентировочная: стоимость 1 метра зависит от камня и ширины. Точную цену мастер назовёт после проверки размеров.',
};

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'MARMAR', logo: '', favicon: '', phones: [], telegram: '', instagram: '',
  address_uz: '', address_ru: '', hours_uz: '', hours_ru: '', map_link: '', map_embed: '',
  languages: ['uz', 'ru'], default_lang: 'uz', currency: 'UZS',
  seo: { title_uz: 'MARMAR', title_ru: 'MARMAR', desc_uz: '', desc_ru: '', keywords: '' },
  maintenance: false, maintenance_uz: '', maintenance_ru: '',
  analytics: { enabled: true, retention_days: 365, metrika_id: '', webvisor: true, ga4_id: '', gtm_id: '' },
  notifications: { sound: true, browser: true },
  privacy: { cookie_banner: true, policy_uz: '', policy_ru: '' },
  sms_login: false,
  cyrillic: true,
  calc: DEFAULT_CALC,
  sill: DEFAULT_SILL,
  branches: [],
};

export type SectionType = 'hero' | 'about' | 'products' | 'gallery' | 'process' | 'contact' | 'custom' | 'story' | 'timeline' | 'stats';

export interface LocalizedBlock {
  title?: string;
  subtitle?: string;
  body?: string;
  btn1?: string;
  btn2?: string;
  steps?: { t: string; d: string }[];
  quote?: string;
  quote_author?: string;
  tagline?: string;        // bosh sahifa: sarlavha ostidagi qisqa shior
}

export interface StatItem { value: string; suffix?: string; uz: string; ru: string }
export interface TimelineItem {
  year: string;
  kind?: 'milestone' | 'trial' | 'award';
  image?: string;
  uz?: { t: string; d: string };
  ru?: { t: string; d: string };
}

export interface SectionContent {
  uz?: LocalizedBlock;
  ru?: LocalizedBlock;
  image?: string;
  image_mobile?: string;
  btn1_link?: string;
  btn2_link?: string;
  show_map?: boolean;
  since?: number;          // ilova: tashkil topgan yil
  items?: (StatItem | TimelineItem)[];
}

export interface Section {
  id: string;
  key: string;
  type: SectionType;
  sort: number;
  enabled: boolean;
  content: SectionContent;
  draft: SectionContent | null;
  draft_sort: number | null;
  draft_enabled: boolean | null;
  updated_at: string;
}

export interface SiteText {
  key: string;
  grp: string;
  uz: string;
  ru: string;
  uz_draft: string | null;
  ru_draft: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name_uz: string;
  name_ru: string;
  sort: number;
  visible: boolean;
  /** toifa sahifasi uchun (bo'sh bo'lsa — standart matn): sarlavha, izoh va H1 ostidagi kirish matni */
  seo_title_uz?: string;
  seo_title_ru?: string;
  seo_desc_uz?: string;
  seo_desc_ru?: string;
  intro_uz?: string;
  intro_ru?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name_uz: string;
  name_ru: string;
  desc_uz: string;
  desc_ru: string;
  price: number | null;
  images: string[];
  visible: boolean;
  featured: boolean;
  sort: number;
  /** turlari: PRODUCT_TYPES dagi id lar (vertikal, gorizontal, ...) */
  types?: string[];
  /** Ombordan (ichki dastur) keladi: o'lcham va material */
  size?: string;
  material?: string;
  /** Ichki dastur omboridagi mahsulot id si — bo'lsa, nomi/narxi/rasmi ombordan boshqariladi */
  stock_id?: string | null;
  /** O'qiladigan manzil: /mahsulot/<slug> (bazada nomdan avtomatik yasaladi) */
  slug?: string;
  created_at: string;
  updated_at: string;
}

/** Mahsulot sahifasi manzili: o'qiladigan slug, bo'lmasa (eski ma'lumot) — id */
export const productPath = (p: Pick<Product, 'id' | 'slug'>) => `/mahsulot/${encodeURIComponent(p.slug || p.id)}`;
/** /mahsulot/:key — slug ham, eski UUID manzil ham topiladi */
export const findProduct = <T extends Pick<Product, 'id' | 'slug'>>(list: T[], key?: string): T | undefined =>
  key ? list.find((x) => x.slug === key) || list.find((x) => x.id === key) : undefined;

/** Katalog filtri uchun yodgorlik turlari */
export const PRODUCT_TYPES: { id: string; uz: string; ru: string }[] = [
  { id: 'vertical', uz: 'Vertikal', ru: 'Вертикальные' },
  { id: 'horizontal', uz: 'Gorizontal', ru: 'Горизонтальные' },
  { id: 'double', uz: 'Ikki kishilik', ru: 'Двойные' },
  { id: 'family', uz: 'Oilaviy', ru: 'Семейные' },
  { id: 'child', uz: 'Bolalar uchun', ru: 'Детские' },
  { id: 'portrait', uz: 'Portretli', ru: 'С портретом' },
];

/** Ma'lumot sahifalari va maqolalar (site_pages) */
export interface SitePage {
  id: string;
  slug: string;
  kind: 'page' | 'faq' | 'article';
  title_uz: string;
  title_ru: string;
  desc_uz: string;
  desc_ru: string;
  body_uz: string;
  body_ru: string;
  image: string;
  visible: boolean;
  sort: number;
  created_at: string;
  updated_at: string;
}

/** Portfolio: tayyorlangan ish (site_portfolio jadvali) */
export interface PortfolioItem {
  id: string;
  title_uz: string;
  title_ru: string;
  material_uz: string;
  material_ru: string;
  size: string;
  design_uz: string;
  design_ru: string;
  region_uz: string;
  region_ru: string;
  images: string[];
  alt_uz: string;
  alt_ru: string;
  product_id: string | null;
  visible: boolean;
  sort: number;
  created_at: string;
  updated_at: string;
}

export interface Media {
  id: string;
  path: string;
  url: string;
  folder: string;
  alt_uz: string;
  alt_ru: string;
  width: number | null;
  height: number | null;
  in_gallery: boolean;
  sort: number;
  created_at: string;
}

export type OrderStatus =
  | 'new' | 'accepted' | 'contacted' | 'estimating' | 'production' | 'ready' | 'installed' | 'completed' | 'cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'new', 'accepted', 'contacted', 'estimating', 'production', 'ready', 'installed', 'completed', 'cancelled',
];

export const STATUS_LABEL: Record<OrderStatus, { uz: string; ru: string }> = {
  new: { uz: 'Yangi', ru: 'Новая' },
  accepted: { uz: 'Qabul qilindi', ru: 'Принята' },
  contacted: { uz: "Bog'lanildi", ru: 'Связались' },
  estimating: { uz: 'Hisob-kitob qilinmoqda', ru: 'Расчёт стоимости' },
  production: { uz: 'Ishlab chiqarishga yuborildi', ru: 'В производстве' },
  ready: { uz: 'Tayyor', ru: 'Готово' },
  installed: { uz: "O'rnatildi", ru: 'Установлено' },
  completed: { uz: 'Yakunlandi', ru: 'Завершено' },
  cancelled: { uz: 'Bekor qilindi', ru: 'Отменено' },
};

/** Yodgorlik konstruktori: mijoz kiritgan yozuv va tanlovlar */
export interface DesignData {
  v: 1;
  name: string;
  born: string;
  died: string;
  text: string;
  stone: 'black' | 'grey' | 'red' | 'white';
  shape: 'rect' | 'arch' | 'wave' | 'slant';
  font: 'classic' | 'modern' | 'italic';
  color: 'gold' | 'silver' | 'dark';
  photo: boolean;
}

export interface News {
  id: string;
  kind: 'news' | 'promo';
  title_uz: string;
  title_ru: string;
  body_uz: string;
  body_ru: string;
  image: string;
  published: boolean;
  pinned: boolean;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  name: string;
  body: string;
  rating: number;
  reply: string;
  lang: string;
  created_at: string;
  status?: 'pending' | 'approved' | 'rejected';
  order_no?: number | null;
}
export interface ReviewsPublic { count: number; avg: number | null; items: Review[] }

export interface Order {
  id: string;
  no: number;
  name: string;
  phone: string;
  country: string | null;
  product_id: string | null;
  product_name: string;
  comment: string;
  attachments: string[];
  source: string;
  lang: Lang;
  status: OrderStatus;
  internal_sale: string | null;
  admin_note: string;
  design?: DesignData | null;
  kind?: 'memorial' | 'sill';
  branch?: string | null;
  sill?: SillData | null;
  session_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderHistory {
  id: number;
  order_id: string;
  status_from: OrderStatus | null;
  status_to: OrderStatus;
  note: string;
  by_name: string | null;
  at: string;
}

export interface SessionRow {
  id: string;
  visitor_id: string;
  started_at: string;
  last_seen: string;
  country: string | null;
  city: string | null;
  device: string | null;
  os: string | null;
  browser: string | null;
  source: string;
  referrer: string | null;
  landing: string | null;
  lang: string | null;
  pages: number;
  active_sec: number;
  ordered: boolean;
}

export interface AuditRow {
  id: number;
  at: string;
  user_id: string | null;
  email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: unknown;
  after: unknown;
}

export interface Stats {
  visitors_today: number;
  visitors_total: number;
  visitors: number;
  sessions: number;
  pageviews: number;
  avg_active_sec: number;
  converted: number;
  orders_today: number;
  orders_total: number;
  orders: number;
  orders_new: number;
  orders_progress: number;
  orders_done: number;
  orders_cancelled: number;
  devices: Record<string, number>;
  countries: { country: string; sessions: number; orders: number }[];
  sources: { source: string; sessions: number }[];
  top_pages: { path: string; views: number }[];
  top_products: { id: string; name: string; views: number; orders: number }[];
  daily: { day: string; visitors: number; orders: number }[];
}
