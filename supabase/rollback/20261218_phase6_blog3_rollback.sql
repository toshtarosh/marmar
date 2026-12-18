-- 6-bosqich blog 3-to'plam (o'zbekcha) — qaytarish: 3 ta yangi maqola o'chiriladi (faqat hali yashirin va matni o'zgarmagan bo'lsa).

delete from site_pages where slug = 'qabr-toshi-buyurtma-qilish' and kind = 'article' and visible = false and md5(body_uz) = '77e626f80c7f59b409a3788592830f20';

delete from site_pages where slug = 'qabr-toshini-ornatish' and kind = 'article' and visible = false and md5(body_uz) = 'b6824f758c5af03fb4231b57195ac485';

delete from site_pages where slug = 'eski-qabr-toshini-almashtirish' and kind = 'article' and visible = false and md5(body_uz) = '1ab37c9c5cd2088793527f74c46bdb15';
