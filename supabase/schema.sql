create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 30),
  primary_color text not null default '#d9fb57' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.teams enable row level security;

grant select, insert, update on table public.teams to authenticated;

create policy "Users can view their own team"
  on public.teams for select
  using (auth.uid() = user_id);

create policy "Users can create their own team"
  on public.teams for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own team"
  on public.teams for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
