import { useEffect, useState, type ReactNode } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { mergeSettings } from '../lib/site';
import { GA4_RE, GTM_RE } from '../lib/analytics';
import type { Lang, SiteSettings } from '../lib/types';
import { ImageField } from './media';
import SillEditor, { cleanSill } from './SillEditor';
import BranchesEditor, { cleanBranches } from './BranchesEditor';
import { Field, Loading, PageHeader, Toggle, useToast } from './ui';

function Box({ title, children, desc }: { title: string; children: ReactNode; desc?: string }) {
  return (
    <div className="a-card">
      <h3 className="font-bold">{title}</h3>
      {desc && <p className="mt-0.5 text-xs text-slate-500">{desc}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const toast = useToast();
  const [s, setS] = useState<SiteSettings | null>(null);
  const [orig, setOrig] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'main').maybeSingle().then(({ data, error }) => {
      if (error) toast(errMsg(error), 'err');
      const v = mergeSettings((data?.value as Partial<SiteSettings>) || null);
      setS(v); setOrig(JSON.stringify(v));
    });
  }, [toast]);

  if (!s) return <Loading />;
  const set = (v: Partial<SiteSettings>) => setS({ ...s, ...v });
  const dirty = JSON.stringify(s) !== orig;

  const save = async () => {
    setBusy(true);
    const clean: SiteSettings = {
      ...s,
      phones: s.phones.map((p) => p.trim()).filter(Boolean),
      map_embed: (s.map_embed.match(/src="([^"]+)"/)?.[1] || s.map_embed).trim(),
      languages: s.languages.length ? s.languages : ['uz'],
      default_lang: s.languages.includes(s.default_lang) ? s.default_lang : (s.languages[0] || 'uz'),
      calc: { ...s.calc, extras: s.calc.extras.filter((x) => x.uz.trim()).map((x) => ({ ...x, uz: x.uz.trim(), ru: x.ru.trim() })) },
      sill: cleanSill(s.sill),
      branches: cleanBranches(s.branches),
      // noto'g'ri formatdagi GA4/GTM identifikatori saqlanmaydi (saytda baribir yuklanmas edi)
      analytics: { ...s.analytics, ga4_id: GA4_RE.test(s.analytics.ga4_id) ? s.analytics.ga4_id : '', gtm_id: GTM_RE.test(s.analytics.gtm_id) ? s.analytics.gtm_id : '' },
    };
    const { error } = await supabase.from('site_settings').upsert({ key: 'main', value: clean });
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    setS(clean); setOrig(JSON.stringify(clean)); toast('Sozlamalar saqlandi va saytda qo\'llandi');
  };

  const toggleLang = (l: Lang, on: boolean) => set({ languages: on ? Array.from(new Set([...s.languages, l])) as Lang[] : s.languages.filter((x) => x !== l) });

  return (
    <div className="pb-20">
      <PageHeader title="Sozlamalar" subtitle="Saqlangandan so'ng saytda darhol qo'llanadi"
        actions={<button className="a-btn" disabled={!dirty || busy} onClick={save}><Save size={16} />Saqlash</button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Box title="Asosiy">
          <Field label="Sayt nomi"><input className="a-input" value={s.site_name} onChange={(e) => set({ site_name: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField label="Logotip" value={s.logo} onChange={(url) => set({ logo: url })} folder="logo" hint="Shaffof fonli PNG yoki SVG" />
            <ImageField label="Favicon" value={s.favicon} onChange={(url) => set({ favicon: url })} folder="logo" aspect={1} hint="Kvadrat, 256×256" />
          </div>
          <div>
            <div className="a-label">Sayt tillari</div>
            <div className="flex gap-6">
              <Toggle checked={s.languages.includes('uz')} onChange={(v) => toggleLang('uz', v)} label="O'zbekcha" />
              <Toggle checked={s.languages.includes('ru')} onChange={(v) => toggleLang('ru', v)} label="Ruscha" />
              <Toggle checked={s.cyrillic !== false} onChange={(v) => set({ cyrillic: v })} label="Ўзбекча (кирилл)" />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Kirill yozuvi: bosh sahifa, katalog, granit toifasi, shartlar, portret, uzoqdan buyurtma, Jizzax va Doʻstlik sahifalari. Matn lotin matndan avtomatik oʻgiriladi.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Standart til"><select className="a-input" value={s.default_lang} onChange={(e) => set({ default_lang: e.target.value as Lang })}><option value="uz">O'zbekcha</option><option value="ru">Ruscha</option></select></Field>
            <Field label="Valyuta"><select className="a-input" value={s.currency} onChange={(e) => set({ currency: e.target.value })}><option value="UZS">So'm (UZS)</option><option value="USD">Dollar (USD)</option></select></Field>
          </div>
        </Box>

        <Box title="Aloqa va manzil">
          <div>
            <div className="a-label">Telefon raqamlari</div>
            <div className="space-y-2">
              {s.phones.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <input className="a-input" value={p} placeholder="+998 90 123 45 67" onChange={(e) => set({ phones: s.phones.map((x, j) => (j === i ? e.target.value : x)) })} />
                  <button className="a-btn-danger !px-2.5" onClick={() => set({ phones: s.phones.filter((_, j) => j !== i) })} aria-label="O'chirish"><Trash2 size={15} /></button>
                </div>
              ))}
              <button className="a-btn-o !py-1.5 text-xs" onClick={() => set({ phones: [...s.phones, '+998 '] })}><Plus size={14} />Raqam qo'shish</button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telegram" hint="@username yoki havola"><input className="a-input" value={s.telegram} onChange={(e) => set({ telegram: e.target.value })} /></Field>
            <Field label="Instagram" hint="@username yoki havola"><input className="a-input" value={s.instagram} onChange={(e) => set({ instagram: e.target.value })} /></Field>
            <Field label="Manzil (O'zbekcha)"><input className="a-input" value={s.address_uz} onChange={(e) => set({ address_uz: e.target.value })} /></Field>
            <Field label="Manzil (Ruscha)"><input className="a-input" value={s.address_ru} onChange={(e) => set({ address_ru: e.target.value })} /></Field>
            <Field label="Ish vaqti (O'zbekcha)"><textarea className="a-input" rows={2} value={s.hours_uz} placeholder="Du–Sh: 8:00–18:00" onChange={(e) => set({ hours_uz: e.target.value })} /></Field>
            <Field label="Ish vaqti (Ruscha)"><textarea className="a-input" rows={2} value={s.hours_ru} placeholder="Пн–Сб: 8:00–18:00" onChange={(e) => set({ hours_ru: e.target.value })} /></Field>
          </div>
          <Field label="Xarita havolasi" hint="Google Maps yoki Yandex xaritada “Ulashish” havolasi"><input className="a-input" value={s.map_link} onChange={(e) => set({ map_link: e.target.value })} /></Field>
          <Field label="Google Maps embed" hint="Google Maps → Ulashish → Xaritani joylashtirish → HTML kodni shu yerga qo'ying"><textarea className="a-input font-mono text-xs" rows={2} value={s.map_embed} onChange={(e) => set({ map_embed: e.target.value })} /></Field>
        </Box>

        <Box title="SEO" desc="Google qidiruvida ko'rinadigan sarlavha va tavsif">
          <Field label="SEO title (O'zbekcha)"><input className="a-input" value={s.seo.title_uz} onChange={(e) => set({ seo: { ...s.seo, title_uz: e.target.value } })} /></Field>
          <Field label="SEO title (Ruscha)"><input className="a-input" value={s.seo.title_ru} onChange={(e) => set({ seo: { ...s.seo, title_ru: e.target.value } })} /></Field>
          <Field label="SEO description (O'zbekcha)"><textarea className="a-input" rows={2} value={s.seo.desc_uz} onChange={(e) => set({ seo: { ...s.seo, desc_uz: e.target.value } })} /></Field>
          <Field label="SEO description (Ruscha)"><textarea className="a-input" rows={2} value={s.seo.desc_ru} onChange={(e) => set({ seo: { ...s.seo, desc_ru: e.target.value } })} /></Field>
          <Field label="Kalit so'zlar (saqlanadi, saytga chiqarilmaydi)" hint="Bu ro'yxat endi sahifalarga meta keywords sifatida yozilmaydi: Google bu tegni hisobga olmaydi, qidiruvda sahifa matni va sarlavhalari muhim. Ro'yxatni maqola va sahifa matnlarini yozishda yo'l-yo'riq sifatida ishlatish mumkin.">
            <textarea className="a-input" rows={5} value={s.seo.keywords} onChange={(e) => set({ seo: { ...s.seo, keywords: e.target.value } })} />
          </Field>
        </Box>

        <Box title="Sayt holati">
          <Toggle checked={s.maintenance} onChange={(v) => set({ maintenance: v })} label="Saytni vaqtincha to'xtatish (texnik ishlar)" />
          {s.maintenance && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Mijozlar faqat quyidagi xabarni ko'radi. Siz /?preview=1 orqali saytni ko'rishingiz mumkin.</p>}
          <Field label="Xabar (O'zbekcha)"><textarea className="a-input" rows={2} value={s.maintenance_uz} onChange={(e) => set({ maintenance_uz: e.target.value })} /></Field>
          <Field label="Xabar (Ruscha)"><textarea className="a-input" rows={2} value={s.maintenance_ru} onChange={(e) => set({ maintenance_ru: e.target.value })} /></Field>
          <Toggle checked={s.sms_login} onChange={(v) => set({ sms_login: v })} label="Mijozlar SMS orqali ro'yxatdan o'tishi" />
        </Box>

        <Box title="Analitika">
          <Toggle checked={s.analytics.enabled} onChange={(v) => set({ analytics: { ...s.analytics, enabled: v } })} label="Tashriflarni kuzatish" />
          <Field label="Statistikani saqlash muddati (kun)" hint="Eski tashrif ma'lumotlari shu muddatdan keyin o'chiriladi (README: avtomatik tozalash)">
            <input className="a-input" type="number" min={30} max={1825} value={s.analytics.retention_days} onChange={(e) => set({ analytics: { ...s.analytics, retention_days: Math.max(30, Number(e.target.value) || 365) } })} />
          </Field>
          <Field label="Yandex Metrika hisoblagich raqami" hint="metrika.yandex.ru'da yaratilgan hisoblagich raqami (faqat raqamlar). Bo'sh qoldirilsa Metrika o'chiq.">
            <input className="a-input" inputMode="numeric" placeholder="masalan, 98765432" value={s.analytics.metrika_id} onChange={(e) => set({ analytics: { ...s.analytics, metrika_id: e.target.value.replace(/\D/g, '').slice(0, 12) } })} />
          </Field>
          <Field label="Google Analytics 4 — o'lchov identifikatori" hint="analytics.google.com → Administrator → Ma'lumotlar oqimlari → G- bilan boshlanadigan identifikator. Bo'sh bo'lsa GA4 o'chiq. Yoqsangiz: (1) Maxfiylik siyosati matniga Google Analytics'ni qo'shing; (2) oqim sozlamalarida «Kengaytirilgan o'lchov → Sahifa ko'rishlari → Brauzer tarixi hodisalari»ni o'chiring — sayt sahifa ko'rilishini o'zi yuboradi, aks holda ikki marta hisoblanadi.">
            <input className="a-input" placeholder="G-XXXXXXXXXX" value={s.analytics.ga4_id} onChange={(e) => set({ analytics: { ...s.analytics, ga4_id: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20) } })} />
            {!!s.analytics.ga4_id && !GA4_RE.test(s.analytics.ga4_id) && <p className="mt-1 text-xs text-rose-600">Format: G-XXXXXXXXXX</p>}
          </Field>
          <Field label="Google Tag Manager — konteyner identifikatori" hint="Ixtiyoriy. Kiritilsa, GA4 sayt kodidan yuklanmaydi — GA4 tegini GTM ichida sozlang (sahifa ko'rilishi: «virtual_page_view» hodisasi). Yandex Metrika tegini GTM'ga qo'shmang: u sayt kodidan yuklanadi, aks holda ikki marta hisoblanadi.">
            <input className="a-input" placeholder="GTM-XXXXXXX" value={s.analytics.gtm_id} onChange={(e) => set({ analytics: { ...s.analytics, gtm_id: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 15) } })} />
            {!!s.analytics.gtm_id && !GTM_RE.test(s.analytics.gtm_id) && <p className="mt-1 text-xs text-rose-600">Format: GTM-XXXXXXX</p>}
          </Field>
          <Toggle checked={s.analytics.webvisor} onChange={(v) => set({ analytics: { ...s.analytics, webvisor: v } })} label="Vebvizor (tashrifchilar harakatini video kabi yozib olish). Yoqsangiz, Maxfiylik siyosati matnining 3-bandini ham yangilang" />
        </Box>

        <Box title="Narx kalkulyatori" desc="Asosiy narx katalogdagi mahsulot narxidan olinadi. Bu yerda — qo'shimchalar. Narx 0 bo'lsa «kelishiladi» deb chiqadi.">
          <Toggle checked={s.calc.enabled} onChange={(v) => set({ calc: { ...s.calc, enabled: v } })} label="Saytda va ilovada kalkulyatorni ko'rsatish" />
          <div className="space-y-2">
            {s.calc.extras.map((x, i) => {
              const upd = (v: Partial<typeof x>) => set({ calc: { ...s.calc, extras: s.calc.extras.map((y, j) => (j === i ? { ...y, ...v } : y)) } });
              return (
                <div key={x.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input className="a-input" placeholder="Nomi (o'zbekcha)" value={x.uz} onChange={(e) => upd({ uz: e.target.value })} />
                    <input className="a-input" placeholder="Nomi (ruscha)" value={x.ru} onChange={(e) => upd({ ru: e.target.value })} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <label className="w-40"><span className="a-label">Narxi, so'm</span><input className="a-input" type="number" min={0} step={1000} value={x.price} onChange={(e) => upd({ price: Math.max(0, Number(e.target.value) || 0) })} /></label>
                    <label className="w-28"><span className="a-label">Ko'pi bilan, dona</span><input className="a-input" type="number" min={1} max={10} value={x.max} onChange={(e) => upd({ max: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} /></label>
                    <div className="mb-1.5"><Toggle checked={x.on} onChange={(v) => upd({ on: v })} label="Ko'rinsin" /></div>
                    <button type="button" className="a-btn-danger ml-auto" onClick={() => set({ calc: { ...s.calc, extras: s.calc.extras.filter((_, j) => j !== i) } })}><Trash2 size={14} /></button>
                  </div>
                </div>
              );
            })}
            <button type="button" className="a-btn-o" onClick={() => set({ calc: { ...s.calc, extras: [...s.calc.extras, { id: 'x' + Date.now().toString(36), uz: '', ru: '', price: 0, on: true, max: 1 }] } })}><Plus size={15} />Qo'shimcha qo'shish</button>
          </div>
          <Field label="Izoh (o'zbekcha)"><textarea className="a-input" rows={2} value={s.calc.note_uz} onChange={(e) => set({ calc: { ...s.calc, note_uz: e.target.value } })} /></Field>
          <Field label="Izoh (ruscha)"><textarea className="a-input" rows={2} value={s.calc.note_ru} onChange={(e) => set({ calc: { ...s.calc, note_ru: e.target.value } })} /></Field>
        </Box>

        <Box title="Filiallar" desc="Saytdagi «Aloqa» bo'limi, ilovadagi «Aloqa» sahifasi va ariza formasidagi filial tanlovi shu ro'yxatdan. Ichki dasturda xodim va savdolar ham shu filiallarga bog'lanadi.">
          <BranchesEditor value={s.branches} onChange={(v) => set({ branches: v })} />
        </Box>

        <Box title="Padakolnik (deraza tokchasi)" desc="Saytdagi narx: 1 metr narxi (tosh va eniga qarab) × uzunlik × soni, qirra uchun qo'shimcha bo'lsa u ham. O'rnatish yo'q — mijoz o'zi olib ketadi.">
          <SillEditor value={s.sill} onChange={(v) => set({ sill: v })} />
        </Box>

        <Box title="Bildirishnomalar">
          <Toggle checked={s.notifications.sound} onChange={(v) => set({ notifications: { ...s.notifications, sound: v } })} label="Yangi buyurtmada ovozli signal" />
          <Toggle checked={s.notifications.browser} onChange={(v) => set({ notifications: { ...s.notifications, browser: v } })} label="Brauzer bildirishnomasi (panel yopiq tabda bo'lsa ham)" />
        </Box>

        <Box title="Cookie va maxfiylik">
          <Toggle checked={s.privacy.cookie_banner} onChange={(v) => set({ privacy: { ...s.privacy, cookie_banner: v } })} label="Rozilik oynasini ko'rsatish" />
          <Field label="Maxfiylik siyosati (O'zbekcha)"><textarea className="a-input" rows={5} value={s.privacy.policy_uz} onChange={(e) => set({ privacy: { ...s.privacy, policy_uz: e.target.value } })} /></Field>
          <Field label="Maxfiylik siyosati (Ruscha)"><textarea className="a-input" rows={5} value={s.privacy.policy_ru} onChange={(e) => set({ privacy: { ...s.privacy, policy_ru: e.target.value } })} /></Field>
        </Box>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-2">
            <span className="text-sm text-slate-600">Saqlanmagan o'zgarishlar bor</span>
            <button className="a-btn" disabled={busy} onClick={save}><Save size={16} />Saqlash</button>
          </div>
        </div>
      )}
    </div>
  );
}
