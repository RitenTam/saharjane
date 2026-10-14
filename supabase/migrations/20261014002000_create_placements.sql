create table if not exists public.placements (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles (id) on delete cascade,
  job_listing_id text not null,
  status text not null
    check (status in ('applied', 'on_hold', 'accepted', 'rejected', 'active', 'retained_30', 'exited_early')),
  placement_date date not null default current_date,
  risk_flag text not null check (risk_flag in ('low', 'medium', 'high')),
  created_at timestamptz not null default now()
);

create index if not exists placements_worker_date_idx
  on public.placements (worker_id, placement_date desc);
create index if not exists placements_job_listing_idx
  on public.placements (job_listing_id);

alter table public.placements enable row level security;
revoke all on table public.placements from anon, authenticated;
grant select, insert, update on table public.placements to authenticated;

drop policy if exists "Agency staff can read their placements"
  on public.placements;
create policy "Agency staff can read their placements"
  on public.placements for select
  to authenticated
  using (
    exists (
      select 1
        from public.profiles as profile
       where profile.id::text = (select auth.uid())::text
         and profile.role = 'agency_staff'
    )
    and exists (
      select 1
        from public.job_listings as job
        join public.employers as employer
          on to_jsonb(employer) ->> 'id' = coalesce(
            to_jsonb(job) ->> 'employer_id',
            to_jsonb(job) ->> 'employerId'
          )
       where to_jsonb(job) ->> 'id' = placements.job_listing_id::text
         and coalesce(
           to_jsonb(employer) ->> 'created_by_agency',
           to_jsonb(employer) ->> 'created_by_agency_id',
           to_jsonb(employer) ->> 'createdByAgencyId'
         ) = (select auth.uid())::text
    )
  );

drop policy if exists "Agency staff can create their placements"
  on public.placements;
create policy "Agency staff can create their placements"
  on public.placements for insert
  to authenticated
  with check (
    exists (
      select 1
        from public.profiles as profile
       where profile.id::text = (select auth.uid())::text
         and profile.role = 'agency_staff'
    )
    and exists (
      select 1
        from public.profiles as worker
       where worker.id::text = placements.worker_id::text
         and worker.role = 'worker'
    )
    and exists (
      select 1
        from public.job_listings as job
        join public.employers as employer
          on to_jsonb(employer) ->> 'id' = coalesce(
            to_jsonb(job) ->> 'employer_id',
            to_jsonb(job) ->> 'employerId'
          )
       where to_jsonb(job) ->> 'id' = placements.job_listing_id::text
         and coalesce(
           to_jsonb(employer) ->> 'created_by_agency',
           to_jsonb(employer) ->> 'created_by_agency_id',
           to_jsonb(employer) ->> 'createdByAgencyId'
         ) = (select auth.uid())::text
    )
  );

drop policy if exists "Agency staff can update their placements"
  on public.placements;
create policy "Agency staff can update their placements"
  on public.placements for update
  to authenticated
  using (
    exists (
      select 1
        from public.profiles as profile
       where profile.id::text = (select auth.uid())::text
         and profile.role = 'agency_staff'
    )
    and exists (
      select 1
        from public.job_listings as job
        join public.employers as employer
          on to_jsonb(employer) ->> 'id' = coalesce(
            to_jsonb(job) ->> 'employer_id',
            to_jsonb(job) ->> 'employerId'
          )
       where to_jsonb(job) ->> 'id' = placements.job_listing_id::text
         and coalesce(
           to_jsonb(employer) ->> 'created_by_agency',
           to_jsonb(employer) ->> 'created_by_agency_id',
           to_jsonb(employer) ->> 'createdByAgencyId'
         ) = (select auth.uid())::text
    )
  )
  with check (
    exists (
      select 1
        from public.profiles as profile
       where profile.id::text = (select auth.uid())::text
         and profile.role = 'agency_staff'
    )
    and exists (
      select 1
        from public.profiles as worker
       where worker.id::text = placements.worker_id::text
         and worker.role = 'worker'
    )
    and exists (
      select 1
        from public.job_listings as job
        join public.employers as employer
          on to_jsonb(employer) ->> 'id' = coalesce(
            to_jsonb(job) ->> 'employer_id',
            to_jsonb(job) ->> 'employerId'
          )
       where to_jsonb(job) ->> 'id' = placements.job_listing_id::text
         and coalesce(
           to_jsonb(employer) ->> 'created_by_agency',
           to_jsonb(employer) ->> 'created_by_agency_id',
           to_jsonb(employer) ->> 'createdByAgencyId'
         ) = (select auth.uid())::text
    )
  );
