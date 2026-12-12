-- 43: Finance page for the admin: money in by month and by district.
-- Income counts the same money as helper pay does:
--   places  = confirmed online place payments + paid places recorded by hand
--   flyers  = confirmed online flyer payments + paid flyers recorded by hand
--   donations are shown on their own and never count towards helper pay.

create or replace function finance_months(p_months int default 12)
returns table (month date, places numeric, flyers numeric, donations numeric, fees numeric,
               online_payments bigint, needs_attention bigint)
language sql stable security definer set search_path = public as $$
  with m as (
    select generate_series(date_trunc('month', current_date) - make_interval(months => greatest(p_months, 1) - 1),
                           date_trunc('month', current_date), interval '1 month')::date as f
  )
  select m.f,
    coalesce((select sum(p.amount) from payments p where p.kind = 'place' and p.status = 'paid'
              and date_trunc('month', p.paid_at)::date = m.f), 0)
    + coalesce((select sum(s.amount) from featured_slots s where not s.is_free and s.amount > 0
              and (s.payment_ref is null or s.payment_ref not like '%NHY-%')
              and date_trunc('month', s.created_at)::date = m.f), 0),
    coalesce((select sum(p.amount) from payments p where p.kind = 'flyer' and p.status = 'paid'
              and date_trunc('month', p.paid_at)::date = m.f), 0)
    + coalesce((select sum(f.amount) from flyers f where coalesce(f.amount, 0) > 0
              and f.payment_ref is not null and f.payment_ref not like '%NHY-%'
              and date_trunc('month', f.created_at)::date = m.f), 0),
    coalesce((select sum(d.amount) from donations d where date_trunc('month', d.donated_on)::date = m.f), 0),
    coalesce((select sum(p.fee) from payments p where p.status = 'paid'
              and date_trunc('month', p.paid_at)::date = m.f), 0),
    (select count(*) from payments p where p.status = 'paid' and date_trunc('month', p.paid_at)::date = m.f),
    (select count(*) from payments p where p.status = 'needs_attention' and date_trunc('month', p.created_at)::date = m.f)
  from m
  where my_role() = 'admin'
  order by m.f
$$;
grant execute on function finance_months(int) to authenticated;

create or replace function finance_districts(p_month date)
returns table (district text, region text, places numeric, flyers numeric, total numeric)
language sql stable security definer set search_path = public as $$
  with m as (select date_trunc('month', p_month)::date as f),
  ev as (
    select p.town_id, p.amount, 'place' as k from payments p, m
      where p.kind = 'place' and p.status = 'paid' and date_trunc('month', p.paid_at)::date = m.f
    union all
    select s.town_id, s.amount, 'place' from featured_slots s, m
      where not s.is_free and s.amount > 0 and (s.payment_ref is null or s.payment_ref not like '%NHY-%')
        and date_trunc('month', s.created_at)::date = m.f
    union all
    select coalesce(p.town_id, f.town_id), p.amount, 'flyer' from payments p left join flyers f on f.id = p.flyer_id, m
      where p.kind = 'flyer' and p.status = 'paid' and date_trunc('month', p.paid_at)::date = m.f
    union all
    select f.town_id, f.amount, 'flyer' from flyers f, m
      where coalesce(f.amount, 0) > 0 and f.payment_ref is not null and f.payment_ref not like '%NHY-%'
        and date_trunc('month', f.created_at)::date = m.f
  )
  select coalesce(d.name, 'All of Ghana / not set'), coalesce(r.name, ''),
    sum(ev.amount) filter (where ev.k = 'place'), sum(ev.amount) filter (where ev.k = 'flyer'), sum(ev.amount)
  from ev
  left join towns t on t.id = ev.town_id
  left join districts d on d.id = t.district_id
  left join regions r on r.id = d.region_id
  where my_role() = 'admin'
  group by d.name, r.name
  order by sum(ev.amount) desc
$$;
grant execute on function finance_districts(date) to authenticated;
