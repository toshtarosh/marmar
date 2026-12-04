-- Ilova "Tabiat" dizayni: yillar ("12 yil", "2014") matnlardan olib tashlandi.
update public.site_sections set
  content = jsonb_set(jsonb_set(content, '{uz,title}', to_jsonb('Tabiat toshidan — abadiy xotira'::text)), '{ru,title}', to_jsonb('Из природного камня — вечная память'::text)),
  updated_at = now()
where key = 'app_hero' and content->'uz'->>'title' like '12 yillik%';

update public.site_sections set
  content = jsonb_set(jsonb_set(content, '{uz,body}', to_jsonb(trim(replace(content->'uz'->>'body', '2014-yilda boshlangan yo''l.', '')))), '{ru,body}', to_jsonb(trim(replace(content->'ru'->>'body', 'Путь, начавшийся в 2014 году.', '')))),
  updated_at = now()
where key = 'app_story';
