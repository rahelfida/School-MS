create type public.user_role as enum ('admin','teacher','accountant');
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'teacher',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.profiles to service_role;

create schema private;
grant usage on schema private to authenticated;
create function private.current_role() returns public.user_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() and is_active $$;

create policy "read own or admin" on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.current_role()) = 'admin');

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin insert into public.profiles (id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();
