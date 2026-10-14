do $$
declare
  risk_flag_type text;
begin
  select columns.data_type
    into risk_flag_type
    from information_schema.columns as columns
   where columns.table_schema = 'public'
     and columns.table_name = 'placements'
     and columns.column_name = 'risk_flag';

  if risk_flag_type = 'boolean' then
    alter table public.placements
      alter column risk_flag drop default;

    alter table public.placements
      alter column risk_flag type text
      using case when risk_flag then 'high' else 'low' end;

    alter table public.placements
      alter column risk_flag set default 'medium';
  elsif risk_flag_type is null then
    raise exception 'public.placements.risk_flag does not exist; apply the placements table migration first.';
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.placements'::regclass
       and conname = 'placements_risk_flag_check'
  ) then
    alter table public.placements
      add constraint placements_risk_flag_check
      check (risk_flag in ('low', 'medium', 'high'));
  end if;
end;
$$;
