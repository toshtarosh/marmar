export const CYR_PREFIX: string;
export const CYR_ROUTES: string[];
export function isCyrRoute(p: string): boolean;
export function isCyrPath(p: string): boolean;
export function stripCyr(p: string): string;
export function cyrHref(p: string): string;
export function cyr(text: string | null | undefined): string;
