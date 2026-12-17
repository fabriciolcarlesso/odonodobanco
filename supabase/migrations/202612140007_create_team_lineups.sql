create table if not exists public.team_lineups (
  team_id uuid primary key references public.teams(id) on delete cascade,
  formation text not null default '4-3-3'
    check (formation in ('4-3-3', '4-4-2', '4-2-3-1', '3-5-2')),
  lineup jsonb not null default '{}'::jsonb
    check (jsonb_typeof(lineup) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.team_lineups enable row level security;
revoke all on table public.team_lineups from public, anon, authenticated;
grant select, insert, update on table public.team_lineups to authenticated;
grant all on table public.team_lineups to service_role;

create policy "Users can view their own team lineup"
  on public.team_lineups for select to authenticated
  using (exists (
    select 1 from public.teams
    where teams.id = team_lineups.team_id and teams.user_id = auth.uid()
  ));

create policy "Users can create their own team lineup"
  on public.team_lineups for insert to authenticated
  with check (exists (
    select 1 from public.teams
    where teams.id = team_lineups.team_id and teams.user_id = auth.uid()
  ));

create policy "Users can update their own team lineup"
  on public.team_lineups for update to authenticated
  using (exists (
    select 1 from public.teams
    where teams.id = team_lineups.team_id and teams.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.teams
    where teams.id = team_lineups.team_id and teams.user_id = auth.uid()
  ));
