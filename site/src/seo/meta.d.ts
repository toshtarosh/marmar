type Lang = 'uz' | 'ru';
type Loc = object;
interface Meta { title: string; desc: string }
interface CatLike { slug: string }

export const SITE: string;
export const CAT_ALIAS: Record<string, string>;
export function catSlug(c: CatLike | null | undefined): string;
export function findCat<T extends CatLike>(cats: T[], s: string | undefined): T | undefined;
export function plain(s: string, max?: number): string;
export function fmtSom(n: number, lang: Lang): string;
export function productMeta(p: Loc & { price?: number | null; size?: string }, cat: CatLike | null | undefined, lang: Lang, site?: string): Meta;
export function categoryMeta(c: Loc, lang: Lang, site?: string): Meta;
export function sitePageMeta(sp: Loc, lang: Lang, site?: string): Meta;
export function staticMeta(page: Loc | undefined, lang: Lang, seo?: { title_uz?: string; title_ru?: string; desc_uz?: string; desc_ru?: string } | null): Meta;

export interface ImgMap { b: string; m: Record<string, [number, number, number[]]> }
export const IMG_SIZES: { card: string; main: string };
export function variantPath(key: string, w: number): string;
export function imgVariants(url: string, map: ImgMap | null | undefined): { srcset: string; w: number; h: number } | null;
