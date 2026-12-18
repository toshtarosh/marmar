-- =====================================================================
-- Vebvizor o'chiriladi (egasi qarori, 18.12.2026).
-- Yandex Metrika roziligingiz bilan faqat cookie orqali statistika yig'adi;
-- sahifadagi harakatlar yozib olinmaydi. Maxfiylik siyosatining 3-bandi
-- shunga moslashtiriladi. Admin panel -> Sozlamalar -> Analitika'dagi
-- "Vebvizor" tugmasi shu qiymatni boshqaradi.
-- Qaytarish: supabase/rollback/20261217_phase3_rollback.sql (3-qism).
-- =====================================================================
update public.site_settings
   set value = jsonb_set(
         jsonb_set(
           jsonb_set(value, '{analytics,webvisor}', 'false'::jsonb),
           '{privacy,policy_uz}',
           to_jsonb(replace(value->'privacy'->>'policy_uz',
             'U cookie fayllardan foydalanadi va Vebvizor vositasi orqali sahifadagi harakatlarni (sahifani aylantirish, bosishlar) yozib oladi.',
             'U cookie fayllardan foydalanib tashriflar statistikasini (koʻrilgan sahifalar, tashrif manbasi, qurilma turi, taxminiy hudud) yigʻadi. Sahifadagi harakatlaringiz yozib olinmaydi: Vebvizor vositasi ishlatilmaydi.'))),
         '{privacy,policy_ru}',
         to_jsonb(replace(value->'privacy'->>'policy_ru',
           'Она использует файлы cookie и с помощью Вебвизора записывает действия на странице (прокрутку, клики).',
           'Она с помощью файлов cookie собирает статистику посещений (просмотренные страницы, источник перехода, тип устройства, примерный регион). Действия на странице не записываются: Вебвизор не используется.')))
 where key = 'main';
