alter table public.profiles
  add column if not exists email text,
  add column if not exists landmark text;

update public.profiles as profiles
set email = users.email
from auth.users as users
where users.id = profiles.id
  and profiles.email is distinct from users.email;

grant update (full_name, phone, neighborhood_id, landmark)
  on public.profiles to authenticated;

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute procedure public.sync_profile_email();

alter table public.job_listings enable row level security;
grant select on public.job_listings to authenticated;
grant insert, update on public.job_listings to authenticated;

drop policy if exists "Authenticated users can read job listings"
  on public.job_listings;
create policy "Authenticated users can read job listings"
  on public.job_listings for select
  to authenticated
  using (true);

drop policy if exists "Agencies can create job listings for their employers"
  on public.job_listings;
create policy "Agencies can create job listings for their employers"
  on public.job_listings for insert
  to authenticated
  with check (
    exists (
      select 1
        from public.employers as employers
        where employers.id::text = job_listings.employer_id::text
          and employers.created_by_agency::text = (select auth.uid())::text
    )
  );

drop policy if exists "Agencies can update job listings for their employers"
  on public.job_listings;
create policy "Agencies can update job listings for their employers"
  on public.job_listings for update
  to authenticated
  using (
    exists (
      select 1
        from public.employers as employers
        where employers.id::text = job_listings.employer_id::text
          and employers.created_by_agency::text = (select auth.uid())::text
    )
  )
  with check (
    exists (
      select 1
        from public.employers as employers
        where employers.id::text = job_listings.employer_id::text
          and employers.created_by_agency::text = (select auth.uid())::text
    )
  );

grant select on public.employers to authenticated;

drop policy if exists "Authenticated users can read employers"
  on public.employers;
create policy "Authenticated users can read employers"
  on public.employers for select
  to authenticated
  using (true);
