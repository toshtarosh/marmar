-- 6-bosqich blog 4-to'plam (o'zbekcha) — qaytarish: 3 ta yangi maqola o'chiriladi (faqat hali yashirin va matni o'zgarmagan bo'lsa).

delete from site_pages where slug = 'xorijdan-buyurtma' and kind = 'article' and visible = false and md5(body_uz) = '806e9ab6851f39e19665f0cb4ab1d2ee';

delete from site_pages where slug = 'xotira-sozlari' and kind = 'article' and visible = false and md5(body_uz) = 'f8931791aa53a58fb957533a8f2b8b48';

delete from site_pages where slug = 'qabr-toshi-olchami' and kind = 'article' and visible = false and md5(body_uz) = '1480d3ece9f00220abed0be97a073d76';
