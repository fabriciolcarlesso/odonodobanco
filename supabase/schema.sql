create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 30),
  primary_color text not null default '#d9fb57' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  balance_brl bigint not null default 0 check (balance_brl >= 0),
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

-- Catalog of fictional free agents. Player attributes are writable only by
-- trusted backend code (service_role); authenticated clients can read players
-- that are free or belong to one of their own teams.
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete set null,

  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 80),
  common_name text,
  short_name text not null check (char_length(short_name) between 1 and 80),
  full_name text not null check (char_length(full_name) between 1 and 140),
  gender text not null default 'male' check (gender in ('male', 'female', 'other')),
  is_fictional boolean not null default true,
  nationality text not null,
  nationality_code char(2),
  birth_date date not null,
  age smallint not null check (age between 15 and 50),
  height_cm smallint not null check (height_cm between 140 and 220),
  weight_kg smallint not null check (weight_kg between 40 and 150),
  portrait_url text,

  primary_position text not null check (primary_position in ('GK','SW','RWB','RB','RCB','CB','LCB','LB','LWB','RDM','CDM','LDM','RM','RCM','CM','LCM','LM','RAM','CAM','LAM','RF','CF','LF','RW','RS','ST','LS','LW')),
  positions text[] not null,
  best_position text check (best_position is null or best_position in ('GK','SW','RWB','RB','RCB','CB','LCB','LB','LWB','RDM','CDM','LDM','RM','RCM','CM','LCM','LM','RAM','CAM','LAM','RF','CF','LF','RW','RS','ST','LS','LW')),
  best_overall smallint check (best_overall is null or best_overall between 1 and 99),
  position_overalls jsonb not null default '{}'::jsonb,
  preferred_foot text not null check (preferred_foot in ('left', 'right')),
  weak_foot smallint not null check (weak_foot between 1 and 5),
  skill_moves smallint not null check (skill_moves between 1 and 5),
  international_reputation smallint not null default 1 check (international_reputation between 1 and 5),
  attacking_work_rate text not null check (attacking_work_rate in ('low', 'medium', 'high')),
  defensive_work_rate text not null check (defensive_work_rate in ('low', 'medium', 'high')),
  body_type text not null default 'Normal',
  body_type_code smallint,
  real_face boolean not null default false,
  player_tags text[] not null default '{}',
  player_traits text[] not null default '{}',

  overall smallint not null check (overall between 1 and 99),
  potential smallint not null check (potential between overall and 99),
  value_brl bigint not null default 0 check (value_brl >= 0),
  wage_eur integer not null default 0 check (wage_eur >= 0),
  total_stats smallint not null default 0 check (total_stats >= 0),
  base_stats smallint not null default 0 check (base_stats >= 0),

  pace smallint not null,
  shooting smallint not null,
  passing smallint not null,
  dribbling smallint not null,
  defending smallint not null,
  physic smallint not null,

  attacking_crossing smallint not null,
  attacking_finishing smallint not null,
  attacking_heading_accuracy smallint not null,
  attacking_short_passing smallint not null,
  attacking_volleys smallint not null,
  skill_dribbling smallint not null,
  skill_curve smallint not null,
  skill_fk_accuracy smallint not null,
  skill_long_passing smallint not null,
  skill_ball_control smallint not null,
  movement_acceleration smallint not null,
  movement_sprint_speed smallint not null,
  movement_agility smallint not null,
  movement_reactions smallint not null,
  movement_balance smallint not null,
  power_shot_power smallint not null,
  power_jumping smallint not null,
  power_stamina smallint not null,
  power_strength smallint not null,
  power_long_shots smallint not null,
  mentality_aggression smallint not null,
  mentality_interceptions smallint not null,
  mentality_positioning smallint not null,
  mentality_vision smallint not null,
  mentality_penalties smallint not null,
  mentality_composure smallint not null,
  defending_awareness smallint not null,
  defending_standing_tackle smallint not null,
  defending_sliding_tackle smallint not null,
  goalkeeping_diving smallint not null,
  goalkeeping_handling smallint not null,
  goalkeeping_kicking smallint not null,
  goalkeeping_positioning smallint not null,
  goalkeeping_reflexes smallint not null,

  development_xp integer not null default 0 check (development_xp >= 0),
  growth_profile jsonb not null default '{}'::jsonb,
  last_developed_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint players_positions_valid check (
    cardinality(positions) > 0
    and positions <@ array['GK','SW','RWB','RB','RCB','CB','LCB','LB','LWB','RDM','CDM','LDM','RM','RCM','CM','LCM','LM','RAM','CAM','LAM','RF','CF','LF','RW','RS','ST','LS','LW']::text[]
    and primary_position = any(positions)
  ),
  constraint players_attributes_range check (
    pace between 1 and 99 and shooting between 1 and 99 and passing between 1 and 99
    and dribbling between 1 and 99 and defending between 1 and 99 and physic between 1 and 99
    and attacking_crossing between 1 and 99 and attacking_finishing between 1 and 99
    and attacking_heading_accuracy between 1 and 99 and attacking_short_passing between 1 and 99
    and attacking_volleys between 1 and 99 and skill_dribbling between 1 and 99
    and skill_curve between 1 and 99 and skill_fk_accuracy between 1 and 99
    and skill_long_passing between 1 and 99 and skill_ball_control between 1 and 99
    and movement_acceleration between 1 and 99 and movement_sprint_speed between 1 and 99
    and movement_agility between 1 and 99 and movement_reactions between 1 and 99
    and movement_balance between 1 and 99 and power_shot_power between 1 and 99
    and power_jumping between 1 and 99 and power_stamina between 1 and 99
    and power_strength between 1 and 99 and power_long_shots between 1 and 99
    and mentality_aggression between 1 and 99 and mentality_interceptions between 1 and 99
    and mentality_positioning between 1 and 99 and mentality_vision between 1 and 99
    and mentality_penalties between 1 and 99 and mentality_composure between 1 and 99
    and defending_awareness between 1 and 99 and defending_standing_tackle between 1 and 99
    and defending_sliding_tackle between 1 and 99 and goalkeeping_diving between 1 and 99
    and goalkeeping_handling between 1 and 99 and goalkeeping_kicking between 1 and 99
    and goalkeeping_positioning between 1 and 99 and goalkeeping_reflexes between 1 and 99
  ),
  constraint players_full_name_unique unique (full_name)
);

create index if not exists players_free_agents_idx on public.players (overall desc, potential desc) where team_id is null and is_active;
create index if not exists players_team_id_idx on public.players (team_id) where team_id is not null;
create index if not exists players_primary_position_idx on public.players (primary_position);

alter table public.players enable row level security;
revoke all on table public.players from public, anon, authenticated;
grant select on table public.players to authenticated;
grant all on table public.players to service_role;

create policy "Authenticated users can view free players and their own team players"
  on public.players for select to authenticated
  using (
    team_id is null
    or exists (
      select 1 from public.teams
      where teams.id = players.team_id and teams.user_id = auth.uid()
    )
  );

create table if not exists public.team_lineups (
  team_id uuid primary key references public.teams(id) on delete cascade,
  formation text not null default '4-3-3'
    check (formation in ('4-3-3', '4-4-2', '4-2-3-1', '3-5-2', 'Personalizado')),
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
