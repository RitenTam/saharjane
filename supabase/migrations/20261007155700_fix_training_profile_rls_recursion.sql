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
