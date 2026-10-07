create table if not exists public.training_programs (
  id uuid primary key default gen_random_uuid(),
  owner_agency_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text not null default '',
  duration text not null check (length(btrim(duration)) > 0),
  delivery_mode text not null check (delivery_mode in ('in_person', 'online')),
  location text not null check (delivery_mode = 'online' or length(btrim(location)) > 0),
  instructor_provider text not null check (length(btrim(instructor_provider)) > 0),
  start_date date not null,
  capacity integer not null check (capacity > 0),
  seats_filled integer not null default 0 check (seats_filled >= 0),
  fee numeric(10, 2) not null default 0 check (fee >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (capacity >= seats_filled)
);

create index if not exists training_programs_start_date_idx
  on public.training_programs (start_date);
create index if not exists training_programs_owner_idx
  on public.training_programs (owner_agency_id, start_date);

create table if not exists public.training_applications (
  id uuid primary key default gen_random_uuid(),
  training_id uuid not null references public.training_programs (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (training_id, worker_id)
);

create index if not exists training_applications_worker_created_idx
  on public.training_applications (worker_id, created_at desc);
create index if not exists training_applications_training_created_idx
  on public.training_applications (training_id, created_at desc);

alter table public.training_programs enable row level security;
alter table public.training_applications enable row level security;

revoke all on table public.training_programs from anon, authenticated;
grant select, delete on public.training_programs to authenticated;
grant insert (title, description, duration, delivery_mode, location, instructor_provider, start_date, capacity, fee)
  on public.training_programs to authenticated;
grant update (title, description, duration, delivery_mode, location, instructor_provider, start_date, capacity, fee)
  on public.training_programs to authenticated;
revoke all on table public.training_applications from anon, authenticated;
grant select on public.training_applications to authenticated;
grant insert (training_id, worker_id) on public.training_applications to authenticated;
grant update (status) on public.training_applications to authenticated;

drop policy if exists "Workers browse and agencies read owned training programs"
  on public.training_programs;
create policy "Workers browse and agencies read owned training programs"
  on public.training_programs for select
  to authenticated
  using (
    owner_agency_id = (select auth.uid())
    or exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'worker'
    )
  );

drop policy if exists "Agencies create their own training programs"
  on public.training_programs;
create policy "Agencies create their own training programs"
  on public.training_programs for insert
  to authenticated
  with check (
    owner_agency_id = (select auth.uid())
    and exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  );

drop policy if exists "Agencies update their own training programs"
  on public.training_programs;
create policy "Agencies update their own training programs"
  on public.training_programs for update
  to authenticated
  using (
    owner_agency_id = (select auth.uid())
    and exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  )
  with check (
    owner_agency_id = (select auth.uid())
    and exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  );

drop policy if exists "Agencies delete their own training programs"
  on public.training_programs;
create policy "Agencies delete their own training programs"
  on public.training_programs for delete
  to authenticated
  using (
    owner_agency_id = (select auth.uid())
    and exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  );

drop policy if exists "Workers and owning agencies read training applications"
  on public.training_applications;
create policy "Workers and owning agencies read training applications"
  on public.training_applications for select
  to authenticated
  using (
    worker_id = (select auth.uid())
    or exists (
      select 1
        from public.training_programs as t
        where t.id = training_applications.training_id
          and t.owner_agency_id = (select auth.uid())
    )
  );

drop policy if exists "Workers apply for training programs"
  on public.training_applications;
create policy "Workers apply for training programs"
  on public.training_applications for insert
  to authenticated
  with check (
    worker_id = (select auth.uid())
    and exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'worker'
    )
  );

drop policy if exists "Owning agencies manage training applications"
  on public.training_applications;
create policy "Owning agencies manage training applications"
  on public.training_applications for update
  to authenticated
  using (
    exists (
      select 1
        from public.training_programs as t
        join public.profiles as p on p.id = t.owner_agency_id
        where t.id = training_applications.training_id
          and t.owner_agency_id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  )
  with check (
    exists (
      select 1
        from public.training_programs as t
        join public.profiles as p on p.id = t.owner_agency_id
        where t.id = training_applications.training_id
          and t.owner_agency_id = (select auth.uid())
          and p.role = 'agency_staff'
    )
  );

create or replace function public.can_read_training_applicant_profile(p_worker_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles as p
      where p.id = (select auth.uid())
        and p.role = 'agency_staff'
  )
  and exists (
    select 1
      from public.training_applications as a
      join public.training_programs as t on t.id = a.training_id
      where a.worker_id = p_worker_id
        and t.owner_agency_id = (select auth.uid())
  );
$$;

revoke all on function public.can_read_training_applicant_profile(uuid) from public, anon;
grant execute on function public.can_read_training_applicant_profile(uuid) to authenticated;

drop policy if exists "Agencies can read training applicants profiles"
  on public.profiles;
create policy "Agencies can read training applicants profiles"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.can_read_training_applicant_profile(profiles.id))
  );

create or replace function public.validate_training_program_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'agency_staff'
    ) then
      raise exception 'Only agency accounts can create training programs.';
    end if;
    new.owner_agency_id := (select auth.uid());
  elsif new.owner_agency_id is distinct from old.owner_agency_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Training ownership and creation details cannot be changed.';
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.validate_training_program_write() from public, anon, authenticated;
drop trigger if exists validate_training_program_write on public.training_programs;
create trigger validate_training_program_write
  before insert or update on public.training_programs
  for each row execute function public.validate_training_program_write();

create or replace function public.validate_training_application_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.worker_id is distinct from (select auth.uid())
    or not exists (
      select 1
        from public.profiles as p
        where p.id = (select auth.uid())
          and p.role = 'worker'
    ) then
    raise exception 'Only workers may apply for training programs for themselves.';
  end if;

  if not exists (
    select 1
      from public.training_programs as t
      where t.id = new.training_id
        and t.start_date >= current_date
        and t.seats_filled < t.capacity
  ) then
    raise exception 'This training program is no longer accepting applications or has no seats available.';
  end if;

  new.status := 'pending';
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.validate_training_application_insert() from public, anon, authenticated;
drop trigger if exists validate_training_application_insert on public.training_applications;
create trigger validate_training_application_insert
  before insert on public.training_applications
  for each row execute function public.validate_training_application_insert();

create or replace function public.validate_training_application_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seats_filled integer;
begin
  if new.id is distinct from old.id
    or new.worker_id is distinct from old.worker_id
    or new.training_id is distinct from old.training_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Training application ownership and creation details cannot be changed.';
  end if;

  if new.status not in ('pending', 'accepted', 'rejected') then
    raise exception 'Invalid training application status.';
  end if;

  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    update public.training_programs
      set seats_filled = seats_filled + 1
      where id = new.training_id
        and seats_filled < capacity
      returning seats_filled into v_seats_filled;

    if not found then
      raise exception 'This training program has no seats available.';
    end if;
  elsif old.status = 'accepted' and new.status is distinct from 'accepted' then
    update public.training_programs
      set seats_filled = seats_filled - 1
      where id = new.training_id
        and seats_filled > 0;
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.validate_training_application_update() from public, anon, authenticated;
drop trigger if exists validate_training_application_update on public.training_applications;
create trigger validate_training_application_update
  before update on public.training_applications
  for each row execute function public.validate_training_application_update();

create or replace function public.release_training_seat_after_application_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'accepted' then
    update public.training_programs
      set seats_filled = seats_filled - 1
      where id = old.training_id
        and seats_filled > 0;
  end if;
  return old;
end;
$$;

revoke all on function public.release_training_seat_after_application_delete() from public, anon, authenticated;
drop trigger if exists release_training_seat_after_application_delete on public.training_applications;
create trigger release_training_seat_after_application_delete
  after delete on public.training_applications
  for each row execute function public.release_training_seat_after_application_delete();

create or replace function public.validate_training_capacity_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.capacity < new.seats_filled then
    raise exception 'Capacity cannot be lower than the number of accepted workers.';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_training_capacity_update() from public, anon, authenticated;
drop trigger if exists validate_training_capacity_update on public.training_programs;
create trigger validate_training_capacity_update
  before update of capacity on public.training_programs
  for each row execute function public.validate_training_capacity_update();
