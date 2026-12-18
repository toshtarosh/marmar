-- 20261218000008_phase5_batch2_ru.sql ni qaytarish: ruscha maydonlar yana bo'sh ('') bo'ladi.

update site_pages set title_ru = '', desc_ru = '', body_ru = '', updated_at = now()
where slug = 'jizzax' and md5(body_ru) = 'ca4aab1f92b3534d2db05f108b9fa2f3';

update site_pages set title_ru = '', desc_ru = '', body_ru = '', updated_at = now()
where slug = 'dostlik' and md5(body_ru) = 'd45c2055d41bc2143bba0c2086231371';

update site_pages set title_ru = '', desc_ru = '', body_ru = '', updated_at = now()
where slug = 'jizzax-viloyati' and md5(body_ru) = '291a2b13bc56bd80cd57835616afcb78';

update site_pages set title_ru = '', desc_ru = '', body_ru = '', updated_at = now()
where slug = 'biz-haqimizda' and md5(body_ru) = 'b087835da7e306b9a328b432060fa265';
