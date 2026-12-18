// Sahifa ochilishi bilan, JS to'plami yuklanishini kutmasdan, index.html'dagi kichik skript
// shu so'rovlarni yuboradi (vite.config.ts uni yig'ishda qo'shadi). Natija window.__SB da turadi,
// src/lib/site.tsx uni birinchi yuklashda ishlatadi.
// Bu ro'yxat src/lib/site.tsx dagi loadAll() so'rovlari bilan AYNAN bir xil bo'lishi shart
// (tartib ham): loadAll'ni o'zgartirsangiz, shu yerni ham o'zgartiring.
// Kalit manzilda (?apikey=) uzatiladi: qo'shimcha sarlavha bo'lmagani uchun brauzer
// oldindan OPTIONS so'rovi yubormaydi (bitta aylanish vaqti tejaladi).
export const BOOT_QUERIES = [
  ['st', 'site_settings?select=value,draft&key=eq.main'],
  ['sec', 'site_sections?select=*&order=sort.asc'],
  ['tx', 'site_texts?select=*'],
  ['cat', 'site_categories?select=*&visible=eq.true&order=sort.asc'],
  ['pr', 'site_products?select=*&visible=eq.true&order=sort.asc,created_at.desc'],
  ['gal', 'site_media?select=*&in_gallery=eq.true&order=sort.asc,created_at.desc'],
  ['nw', 'site_news?select=*&published=eq.true&order=pinned.desc,created_at.desc&limit=30'],
  ['rv', 'rpc/site_reviews_public?p_limit=40'],
  ['pgs', 'site_pages?select=*&visible=eq.true&order=sort.asc,created_at.desc'],
  ['pf', 'site_portfolio?select=*&visible=eq.true&order=sort.asc,created_at.desc'],
];

/** index.html <head> ga qo'yiladigan skript matni (ES5, kutubxonasiz) */
export function bootScript(url, key) {
  return `(function(){try{var p=location.pathname,s=location.search,m=/[?&]__p=([^&]*)/.exec(s);if(m)p=decodeURIComponent(m[1]);`
    + `if(/^\\/admin(\\/|$)/.test(p)||/[?&]preview=1/.test(s)||sessionStorage.getItem('marmar_preview')==='1')return;`
    + `var U=${JSON.stringify(url + '/rest/v1/')},K=${JSON.stringify(key)},Q=${JSON.stringify(BOOT_QUERIES)},o={};`
    + `Q.forEach(function(x){o[x[0]]=fetch(U+x[1]+'&apikey='+K).then(function(r){return r.json().then(function(j){return r.ok?{data:j,error:null}:{data:null,error:{message:(j&&j.message)||String(r.status)}}})})`
    + `.catch(function(e){return{data:null,error:{message:String(e&&e.message||e)}}})});window.__SB=o}catch(e){}})();`;
}
