-- 42: Let posters remove their own flyers, and staff remove any flyer.
-- A paid flyer is kept as a record (it counts in income and pay reports) and simply stops showing.
-- An unpaid flyer that never went live is deleted outright. Payments are not refunded.

alter table flyers add column if not exists removed_at timestamptz;
alter table flyers add column if not exists removed_by uuid references profiles(id);

create or replace function remove_flyer(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare f flyers;
begin
  select * into f from flyers where id = p_id;
  if not found then raise exception 'Flyer not found'; end if;
  if f.owner_id <> auth.uid() and not is_staff() then raise exception 'You can only remove your own flyers'; end if;
  if f.removed_at is not null then return 'already removed'; end if;

  if f.payment_ref is null and coalesce(f.amount, 0) = 0 and f.status <> 'approved' then
    delete from flyers where id = p_id;
    return 'deleted';
  end if;

  update flyers
     set removed_at = now(),
         removed_by = auth.uid(),
         ends_on = case when ends_on is null then null else least(ends_on, current_date - 1) end
   where id = p_id;
  return 'removed';
end $$;
grant execute on function remove_flyer(uuid) to authenticated;

-- Removed flyers never show publicly, even if approved later by mistake
drop policy if exists "public read live" on flyers;
create policy "public read live" on flyers for select using (
  (status = 'approved' and removed_at is null and current_date between starts_on and ends_on and event_date >= current_date)
  or owner_id = auth.uid() or is_staff());

create or replace function town_flyers(p_town int)
returns table (id uuid, title text, event_date date, event_time text, venue_name text, image_path text, town_name text)
language sql stable security invoker set search_path = public as $$
  select f.id, f.title, f.event_date, f.event_time, f.venue_name, f.image_path, t.name
  from flyers f join towns t on t.id = f.town_id
  where f.status = 'approved' and f.removed_at is null
    and current_date between f.starts_on and f.ends_on and f.event_date >= current_date
    and t.district_id = (select district_id from towns where id = p_town)
  order by (f.town_id = p_town) desc, f.event_date, f.created_at
  limit 12
$$;
grant execute on function town_flyers(int) to anon, authenticated;
