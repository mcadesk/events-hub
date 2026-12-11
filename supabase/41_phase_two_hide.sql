-- 41: Focus the launch on Ejisu and Juaben (90-day plan, Dec 2026).
-- Hides the Obuasi, Obuasi East and Bibiani-Anhwiaso-Bekwai towns from the public site.
-- Nothing is deleted. To open an area again, use Show on the admin Towns page,
-- or run the same statement with active = true.
update towns set active = false
where district_id in (
  select id from districts
  where slug in ('obuasi-municipal', 'obuasi-east-municipal', 'bibiani-anhwiaso-bekwai-municipal')
);

-- Check: should list only Ejisu Municipal and Juaben Municipal.
select d.name, count(*) as open_towns
from towns t join districts d on d.id = t.district_id
where t.active
group by d.name order by d.name;
