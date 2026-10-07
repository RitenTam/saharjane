create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles (id) on delete cascade,
  job_id text not null,
  agency_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'on_hold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id, job_id)
);

create index if not exists applications_agency_created_at_idx
  on public.applications (agency_id, created_at desc);
create index if not exists applications_worker_created_at_idx
  on public.applications (worker_id, created_at desc);

alter table public.applications enable row level security;
revoke all on table public.applications from anon, authenticated;
grant select on table public.applications to authenticated;
grant insert (worker_id, job_id) on public.applications to authenticated;
grant update (status) on public.applications to authenticated;

create or replace function public.resolve_application_agency_id(p_job_id text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job jsonb;
  v_employer jsonb;
  v_employer_id text;
  v_agency_id text;
begin
  select pg_catalog.to_jsonb(j)
    into v_job
    from public.job_listings as j
    where pg_catalog.to_jsonb(j) ->> 'id' = p_job_id
    limit 1;

  if v_job is null then
    raise exception 'The selected job listing does not exist.';
  end if;

  v_employer_id := coalesce(v_job ->> 'employer_id', v_job ->> 'employerId');
  if v_employer_id is null or v_employer_id = '' then
    raise exception 'The selected job listing has no employer.';
  end if;

  select pg_catalog.to_jsonb(e)
    into v_employer
    from public.employers as e
    where pg_catalog.to_jsonb(e) ->> 'id' = v_employer_id
    limit 1;

  v_agency_id := coalesce(
    v_employer ->> 'createdByAgencyId',
    v_employer ->> 'created_by_agency_id',
    v_employer ->> 'created_by_agency'
  );

  if v_agency_id is null or v_agency_id = '' then
    raise exception 'The selected job listing is not owned by an agency.';
  end if;

  if not exists (
    select 1
      from public.profiles as p
      where p.id = v_agency_id::uuid
        and p.role = 'agency_staff'
  ) then
    raise exception 'The selected job listing has no valid agency owner.';
  end if;

  return v_agency_id::uuid;
end;
$$;

revoke all on function public.resolve_application_agency_id(text) from public, anon, authenticated;

create or replace function public.prepare_job_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.worker_id is distinct from (select auth.uid()) then
    raise exception 'Workers may only apply for themselves.';
  end if;

  if not exists (
    select 1
      from public.profiles as p
      where p.id = new.worker_id
        and p.role = 'worker'
  ) then
    raise exception 'Only worker accounts may apply for jobs.';
  end if;

  new.agency_id := public.resolve_application_agency_id(new.job_id);
  new.status := 'pending';
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.prepare_job_application() from public, anon, authenticated;

drop trigger if exists prepare_job_application_before_insert on public.applications;
create trigger prepare_job_application_before_insert
  before insert on public.applications
  for each row execute function public.prepare_job_application();

create or replace function public.validate_job_application_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.worker_id is distinct from old.worker_id
    or new.job_id is distinct from old.job_id
    or new.agency_id is distinct from old.agency_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Application ownership and creation details cannot be changed.';
  end if;

  if new.status not in ('pending', 'accepted', 'rejected', 'on_hold') then
    raise exception 'Invalid application status.';
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.validate_job_application_update() from public, anon, authenticated;

drop trigger if exists validate_job_application_before_update on public.applications;
create trigger validate_job_application_before_update
  before update on public.applications
  for each row execute function public.validate_job_application_update();

drop policy if exists "Workers and owning agencies can read applications" on public.applications;
create policy "Workers and owning agencies can read applications"
  on public.applications for select
  to authenticated
  using (
    worker_id = (select auth.uid())
    or agency_id = (select auth.uid())
  );

drop policy if exists "Workers can apply for jobs" on public.applications;
create policy "Workers can apply for jobs"
  on public.applications for insert
  to authenticated
  with check (
    worker_id = (select auth.uid())
    and status = 'pending'
  );

drop policy if exists "Owning agencies can update application status" on public.applications;
create policy "Owning agencies can update application status"
  on public.applications for update
  to authenticated
  using (
    agency_id = (select auth.uid())
  )
  with check (
    agency_id = (select auth.uid())
  );

drop policy if exists "Agencies can read applicant profiles" on public.profiles;
create policy "Agencies can read applicant profiles"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
        from public.applications as a
        where a.worker_id = profiles.id
          and a.agency_id = (select auth.uid())
    )
  );

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  status text not null check (status in ('accepted', 'rejected', 'on_hold')),
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists notifications_worker_created_at_idx
  on public.notifications (worker_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists "Workers can read their notifications" on public.notifications;
create policy "Workers can read their notifications"
  on public.notifications for select
  to authenticated
  using (worker_id = (select auth.uid()));

drop policy if exists "Workers can mark their notifications read" on public.notifications;
create policy "Workers can mark their notifications read"
  on public.notifications for update
  to authenticated
  using (worker_id = (select auth.uid()))
  with check (worker_id = (select auth.uid()));

create or replace function public.notify_worker_of_application_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job jsonb;
  v_title text;
  v_action text;
begin
  if new.status is not distinct from old.status
    or new.status not in ('accepted', 'rejected', 'on_hold') then
    return new;
  end if;

  select pg_catalog.to_jsonb(j)
    into v_job
    from public.job_listings as j
    where pg_catalog.to_jsonb(j) ->> 'id' = new.job_id
    limit 1;

  v_title := coalesce(v_job ->> 'title', 'your job application');
  v_action := case new.status
    when 'accepted' then 'accepted'
    when 'rejected' then 'rejected'
    else 'put on hold'
  end;

  insert into public.notifications (worker_id, application_id, status, message)
  values (
    new.worker_id,
    new.id,
    new.status,
    pg_catalog.format('Your application for %s was %s.', v_title, v_action)
  );

  return new;
end;
$$;

revoke all on function public.notify_worker_of_application_status() from public, anon, authenticated;

drop trigger if exists notify_worker_after_application_status_update on public.applications;
create trigger notify_worker_after_application_status_update
  after update of status on public.applications
  for each row execute function public.notify_worker_of_application_status();
