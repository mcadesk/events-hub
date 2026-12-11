-- YAHYIAM — new category: Artisans & home services
-- For getting a house, hall or room ready for an event (and everyday jobs): plumbers, electricians,
-- carpenters, upholsterers and furnishers, painters, masons and more.
do $$
declare v_sort int;
begin
  if not exists (select 1 from categories where slug = 'artisans') then
    select sort + 1 into v_sort from categories where slug = 'decorators' and parent_id is null;
    v_sort := coalesce(v_sort, 7);
    update categories set sort = sort + 1 where parent_id is null and sort >= v_sort;
    insert into categories (name, slug, tier, sort) values ('Artisans & home services', 'artisans', 'standard', v_sort);
  end if;
end $$;

insert into categories (parent_id, name, slug, tier, sort)
select p.id, s.name, s.slug, 'standard', s.sort
from (values
  ('Plumbers',                               'artisans-plumbers',      1),
  ('Electricians and wiring',                'artisans-electricians',  2),
  ('Carpenters and furniture makers',        'artisans-carpenters',    3),
  ('Upholsterers and furnishers',            'artisans-upholstery',    4),
  ('Curtains and interior finishing',        'artisans-interiors',     5),
  ('Painters',                               'artisans-painters',      6),
  ('Masons, tilers and plasterers',          'artisans-masons',        7),
  ('Welders and metal works',                'artisans-welders',       8),
  ('Aluminium, glass and POP ceilings',      'artisans-aluminium',     9),
  ('AC, fridge and appliance repairers',     'artisans-ac-repair',    10),
  ('Cleaners and fumigation',                'artisans-cleaners',     11),
  ('Gardeners and landscaping',              'artisans-gardeners',    12)
) as s(name, slug, sort)
cross join (select id from categories where slug = 'artisans') p
on conflict (slug) do nothing;

select c.name, c.sort, (select count(*) from categories s where s.parent_id = c.id) as types
from categories c where c.parent_id is null order by c.sort;
