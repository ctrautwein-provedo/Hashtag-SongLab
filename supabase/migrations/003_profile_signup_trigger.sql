-- ============================================================================
-- #Hashtag SongLab - Migration 003: Automatische Profil-Erstellung bei SignUp
-- Behebt das Problem, dass bei aktivierter E-Mail-Bestätigung in Supabase
-- ein neuer User zwar in auth.users, aber mangels aktiver Session nicht per
-- Client-INSERT in public.profiles eingetragen wird.
-- ============================================================================

-- 1. Sicherstellen, dass auch nicht eingeloggte Besucher den Einladungscode prüfen dürfen
grant execute on function public.verify_invite_code(text) to anon, authenticated;

-- 2. Trigger-Funktion: legt automatisch ein Profil an, sobald ein User in auth.users entsteht
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
  v_instruments text[];
  v_role text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'Bandmitglied'), '@', 1)
  );

  if jsonb_typeof(new.raw_user_meta_data -> 'instruments') = 'array' then
    select coalesce(array_agg(elem), '{}')
    into v_instruments
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'instruments') as elem;
  else
    v_instruments := '{}';
  end if;

  -- Der allererste Benutzer in einer leeren Band wird automatisch Admin
  if not exists (select 1 from public.profiles) then
    v_role := 'admin';
  else
    v_role := 'member';
  end if;

  insert into public.profiles (id, display_name, email, role, instruments, xp)
  values (
    new.id,
    v_display_name,
    coalesce(new.email, ''),
    v_role,
    v_instruments,
    20
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 3. Backfill: Bestehende auth.users ohne Profil nachträglich in public.profiles eintragen
insert into public.profiles (id, display_name, email, role, instruments, xp)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(u.email, 'Bandmitglied'), '@', 1)
  ) as display_name,
  coalesce(u.email, '') as email,
  case
    when not exists (select 1 from public.profiles) and row_number() over (order by u.created_at) = 1
      then 'admin'
    else 'member'
  end as role,
  '{}'::text[] as instruments,
  20 as xp
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);
