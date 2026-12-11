-- YAHYIAM — admins can add categories from the dashboard (needs the id sequence);
-- numbering moved past the Artisans rows that were added with hand-picked ids (1000-1012).
grant usage, select on sequence public.categories_id_seq to authenticated;
select setval('public.categories_id_seq', (select max(id) from public.categories));
