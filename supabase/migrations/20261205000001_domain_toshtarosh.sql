-- Domen nomi: MARMAR.uz -> toshtarosh.uz (ilova tarixidagi matn)
update public.site_sections
set content = replace(replace(content::text, 'MARMAR.uz', 'toshtarosh.uz'), 'marmar.uz', 'toshtarosh.uz')::jsonb,
    draft = case when draft is null then null else replace(replace(draft::text, 'MARMAR.uz', 'toshtarosh.uz'), 'marmar.uz', 'toshtarosh.uz')::jsonb end,
    updated_at = now()
where content::text ilike '%marmar.uz%' or coalesce(draft::text, '') ilike '%marmar.uz%';
