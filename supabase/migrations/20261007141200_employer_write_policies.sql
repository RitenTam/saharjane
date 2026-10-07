alter table public.employers enable row level security;

grant select, insert, update on table public.employers to authenticated;

drop policy if exists "Agencies can create employers"
  on public.employers;
create policy "Agencies can create employers"
  on public.employers for insert
  to authenticated
  with check (
    created_by_agency::text = (select auth.uid())::text
    and exists (
      select 1
        from public.profiles as profiles
        where profiles.id = (select auth.uid())
          and profiles.role = 'agency_staff'
    )
  );

drop policy if exists "Agencies can update their employers"
  on public.employers;
create policy "Agencies can update their employers"
  on public.employers for update
  to authenticated
  using (
    created_by_agency::text = (select auth.uid())::text
    and exists (
      select 1
        from public.profiles as profiles
        where profiles.id = (select auth.uid())
          and profiles.role = 'agency_staff'
    )
  )
  with check (
    created_by_agency::text = (select auth.uid())::text
    and exists (
      select 1
        from public.profiles as profiles
        where profiles.id = (select auth.uid())
          and profiles.role = 'agency_staff'
    )
  );
