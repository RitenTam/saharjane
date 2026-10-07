alter table public.neighborhoods enable row level security;

grant select on table public.neighborhoods to anon, authenticated;

drop policy if exists "Anyone can read neighborhoods"
  on public.neighborhoods;
create policy "Anyone can read neighborhoods"
  on public.neighborhoods for select
  to anon, authenticated
  using (true);

insert into public.neighborhoods (
  id,
  name,
  avg_rent,
  avg_food_cost,
  avg_transport_cost
)
select
  seed.id,
  seed.name,
  seed.avg_rent,
  seed.avg_food_cost,
  seed.avg_transport_cost
from (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'Kalanki', 6000, 7000, 1500),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'Koteshwor', 6500, 7000, 1500),
    ('10000000-0000-4000-8000-000000000003'::uuid, 'Balaju', 5500, 6500, 1200),
    ('10000000-0000-4000-8000-000000000004'::uuid, 'Thamel', 10000, 9000, 1000),
    ('10000000-0000-4000-8000-000000000005'::uuid, 'Baneshwor', 8000, 8000, 1500),
    ('10000000-0000-4000-8000-000000000006'::uuid, 'Boudha', 7000, 7500, 1800)
) as seed(id, name, avg_rent, avg_food_cost, avg_transport_cost)
where not exists (
  select 1
    from public.neighborhoods as existing
    where existing.name = seed.name
);
