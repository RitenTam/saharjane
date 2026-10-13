create function public.sync_profile_role_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'role' in ('worker', 'agency_staff') then
    update public.profiles
    set role = new.raw_user_meta_data ->> 'role'
    where id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_profile_role_from_auth() from public, anon, authenticated;

create trigger on_auth_user_role_updated
  after update of raw_user_meta_data on auth.users
  for each row
  when (old.raw_user_meta_data ->> 'role' is distinct from new.raw_user_meta_data ->> 'role')
  execute procedure public.sync_profile_role_from_auth();
