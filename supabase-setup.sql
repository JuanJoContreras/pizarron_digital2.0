-- =====================================================
-- PIZARRÓN MULTIEMPRESA - SETUP SUPABASE
-- Copia y pega TODO esto en Supabase > SQL Editor > Run
-- =====================================================

-- 1. Tabla de perfiles (extiende auth.users con rol)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now()
);

-- 2. Tabla de áreas/empresas (compartidas entre todos)
create table if not exists public.areas (
  id text primary key,
  name text not null,
  color text not null default '#64748b',
  created_at timestamptz default now()
);

-- 3. Tabla de tareas
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  area_id text references public.areas(id),
  period text not null default 'diaria' check (period in ('diaria','semanal','mensual','anual')),
  state text not null default 'pendiente' check (state in ('pendiente','iniciada','retrasada','pausada','finalizada')),
  due_date date,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists tasks_owner_idx on public.tasks(owner_id);
create index if not exists tasks_assignee_idx on public.tasks(assignee_id);

-- 4. Trigger para updated_at
create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tasks_touch_updated_at on public.tasks;
create trigger tasks_touch_updated_at
  before update on public.tasks
  for each row execute function public.touch_updated_at();

-- 5. Trigger: al crear usuario en auth, crear profile automáticamente
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'user')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.tasks enable row level security;

-- Helper: ¿el usuario actual es admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql stable security definer;

-- POLÍTICAS: PROFILES
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles
  for select using (auth.uid() is not null);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin());

-- POLÍTICAS: AREAS (todos leen, solo admin escribe)
drop policy if exists "areas_select_all" on public.areas;
create policy "areas_select_all" on public.areas
  for select using (auth.uid() is not null);

drop policy if exists "areas_admin_write" on public.areas;
create policy "areas_admin_write" on public.areas
  for all using (public.is_admin());

-- POLÍTICAS: TASKS
-- admin ve todo
drop policy if exists "tasks_admin_all" on public.tasks;
create policy "tasks_admin_all" on public.tasks
  for all using (public.is_admin());

-- usuario ve sus tareas (creadas por él o asignadas a él)
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select using (
    auth.uid() = owner_id or auth.uid() = assignee_id
  );

-- usuario crea sus propias tareas
drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert with check (auth.uid() = owner_id);

-- usuario actualiza tareas propias o asignadas a él
drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update using (
    auth.uid() = owner_id or auth.uid() = assignee_id
  );

-- usuario elimina solo sus propias tareas
drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete using (auth.uid() = owner_id);

-- =====================================================
-- SEED: ÁREAS INICIALES
-- =====================================================

insert into public.areas (id, name, color) values
  ('claroglass', 'ClaroGlass', '#0ea5e9'),
  ('proposito180', 'Propósito 180', '#84cc16'),
  ('ganesh', 'Ganesh', '#f59e0b'),
  ('personal', 'Personal/Finanzas', '#a855f7'),
  ('slot5', '+ Empresa 5', '#64748b'),
  ('slot6', '+ Empresa 6', '#64748b')
on conflict (id) do nothing;

-- =====================================================
-- HACER ADMIN A UN USUARIO MANUALMENTE
-- =====================================================
-- Después de registrar tu primer usuario, ejecuta esto
-- cambiando el email:
--
--   update public.profiles set role = 'admin'
--   where email = 'tucorreo@ejemplo.com';
-- =====================================================
