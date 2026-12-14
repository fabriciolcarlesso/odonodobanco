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
  value_eur bigint not null default 0 check (value_eur >= 0),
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
-- Creates five Brazilian fictional free agents for each playable SoFIFA position.
-- This seed is idempotent: rerunning it does not duplicate names.
with positions(position, position_order) as (
  values
    ('GK', 1), ('SW', 2), ('RWB', 3), ('RB', 4), ('RCB', 5), ('CB', 6), ('LCB', 7),
    ('LB', 8), ('LWB', 9), ('RDM', 10), ('CDM', 11), ('LDM', 12), ('RM', 13),
    ('RCM', 14), ('CM', 15), ('LCM', 16), ('LM', 17), ('RAM', 18), ('CAM', 19),
    ('LAM', 20), ('RF', 21), ('CF', 22), ('LF', 23), ('RW', 24), ('RS', 25),
    ('ST', 26), ('LS', 27), ('LW', 28)
),
levels(level_order, overall) as (
  values (1, 42), (2, 55), (3, 68), (4, 81), (5, 94)
),
numbered as (
  select positions.position,
    positions.position_order,
    levels.level_order,
    levels.overall
  from positions cross join levels
),
named as (
  select numbered.*,
    (array[
      'João','Pedro','Lucas','Gabriel','Matheus','Guilherme','Rafael','Bruno','Felipe','Thiago',
      'André','Caio','Vinícius','Eduardo','Diego','Leonardo','Marcos','Renan','Igor','Vitor',
      'Davi','Enzo','Samuel','Arthur','Nicolas','Daniel','Heitor','Murilo'
    ])[((position_order - 1 + (level_order - 1) * 5) % 28) + 1] as first_name,
    (array['Silva','Santos','Oliveira','Souza','Rodrigues'])[level_order] as last_name,
    (16 + floor(random() * 22))::smallint as age,
    (case when position in ('GK','SW','RCB','CB','LCB') then 184 + floor(random() * 18)
      else 163 + floor(random() * 29) end)::smallint as height_cm,
    (case when position in ('GK','SW','RCB','CB','LCB') then 76 + floor(random() * 22)
      else 57 + floor(random() * 27) end)::smallint as weight_kg,
    (case when random() < 0.5 then 'left' else 'right' end) as preferred_foot,
    (1 + floor(random() * 5))::smallint as weak_foot,
    (1 + floor(random() * 5))::smallint as skill_moves,
    (1 + floor(random() * 3))::smallint as work_rate_roll,
    case when random() < 0.34 then 'Lean' when random() < 0.5 then 'Stocky' else 'Normal' end as body_type
  from numbered
),
roles as (
  select named.*,
    case when position in ('ST','LS','RS','CF','LF','RF','LW','RW') then 8
      when position in ('CAM','LAM','RAM','CM','LCM','RCM','CDM','LDM','RDM','LM','RM') then 3
      when position = 'GK' then -12 else -2 end as attack_bonus,
    case when position in ('SW','RWB','RB','RCB','CB','LCB','LB','LWB') then 9
      when position in ('CDM','LDM','RDM','CM','LCM','RCM') then 3
      when position = 'GK' then -14 else -4 end as defense_bonus,
    case when position in ('LW','RW','LM','RM','LS','RS','LF','RF') then 7
      when position = 'GK' then -25 else 2 end as speed_bonus
  from named
),
ratings as (
  select roles.*,
    greatest(1, least(99, overall + speed_bonus + (random() * 13 - 6)::integer))::smallint as pace,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as shooting,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as passing,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as dribbling,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as defending,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as physic,

    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as attacking_crossing,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as attacking_finishing,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as attacking_heading_accuracy,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as attacking_short_passing,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as attacking_volleys,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as skill_dribbling,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as skill_curve,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as skill_fk_accuracy,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as skill_long_passing,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as skill_ball_control,
    greatest(1, least(99, overall + speed_bonus + (random() * 13 - 6)::integer))::smallint as movement_acceleration,
    greatest(1, least(99, overall + speed_bonus + (random() * 13 - 6)::integer))::smallint as movement_sprint_speed,
    greatest(1, least(99, overall + speed_bonus + (random() * 13 - 6)::integer))::smallint as movement_agility,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as movement_reactions,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as movement_balance,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as power_shot_power,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as power_jumping,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as power_stamina,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as power_strength,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as power_long_shots,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as mentality_aggression,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as mentality_interceptions,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as mentality_positioning,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as mentality_vision,
    greatest(1, least(99, overall + attack_bonus + (random() * 13 - 6)::integer))::smallint as mentality_penalties,
    greatest(1, least(99, overall + (random() * 13 - 6)::integer))::smallint as mentality_composure,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as defending_awareness,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as defending_standing_tackle,
    greatest(1, least(99, overall + defense_bonus + (random() * 13 - 6)::integer))::smallint as defending_sliding_tackle,
    (case when position = 'GK' then greatest(1, least(99, overall + (random() * 13 - 6)::integer)) else 8 + floor(random() * 14)::integer end)::smallint as goalkeeping_diving,
    (case when position = 'GK' then greatest(1, least(99, overall + (random() * 13 - 6)::integer)) else 8 + floor(random() * 14)::integer end)::smallint as goalkeeping_handling,
    (case when position = 'GK' then greatest(1, least(99, overall + (random() * 13 - 6)::integer)) else 8 + floor(random() * 14)::integer end)::smallint as goalkeeping_kicking,
    (case when position = 'GK' then greatest(1, least(99, overall + (random() * 13 - 6)::integer)) else 8 + floor(random() * 14)::integer end)::smallint as goalkeeping_positioning,
    (case when position = 'GK' then greatest(1, least(99, overall + (random() * 13 - 6)::integer)) else 8 + floor(random() * 14)::integer end)::smallint as goalkeeping_reflexes
  from roles
)
insert into public.players (
  id, team_id, first_name, last_name, common_name, short_name, full_name, gender,
  is_fictional, nationality, nationality_code, birth_date, age, height_cm, weight_kg,
  portrait_url, primary_position, positions, best_position, best_overall, position_overalls,
  preferred_foot, weak_foot, skill_moves, international_reputation, attacking_work_rate,
  defensive_work_rate, body_type, body_type_code, real_face, player_tags, player_traits,
  overall, potential, value_eur, wage_eur, total_stats, base_stats,
  pace, shooting, passing, dribbling, defending, physic,
  attacking_crossing, attacking_finishing, attacking_heading_accuracy, attacking_short_passing,
  attacking_volleys, skill_dribbling, skill_curve, skill_fk_accuracy, skill_long_passing,
  skill_ball_control, movement_acceleration, movement_sprint_speed, movement_agility,
  movement_reactions, movement_balance, power_shot_power, power_jumping, power_stamina,
  power_strength, power_long_shots, mentality_aggression, mentality_interceptions,
  mentality_positioning, mentality_vision, mentality_penalties, mentality_composure,
  defending_awareness, defending_standing_tackle, defending_sliding_tackle,
  goalkeeping_diving, goalkeeping_handling, goalkeeping_kicking, goalkeeping_positioning,
  goalkeeping_reflexes, development_xp, growth_profile, last_developed_at, is_active,
  created_at, updated_at
)
select
  gen_random_uuid(), null, first_name, last_name, null, first_name || ' ' || last_name,
  first_name || ' ' || last_name, 'male', true, 'Brasil', 'BR',
  (current_date - make_interval(years => age::integer) - (floor(random() * 365)::integer * interval '1 day'))::date,
  age, height_cm, weight_kg, null, position, array[position], position, overall,
  jsonb_build_object(position, overall), preferred_foot, weak_foot, skill_moves,
  case when overall >= 90 then 4 when overall >= 80 then 3 when overall >= 65 then 2 else 1 end,
  (array['low','medium','high'])[work_rate_roll],
  (array['low','medium','high'])[4 - work_rate_roll], body_type,
  case body_type when 'Lean' then 1 when 'Normal' then 2 else 3 end,
  false, '{}'::text[], '{}'::text[], overall,
  least(99, overall + 2 + floor(random() * least(20, greatest(2, 99 - overall + 1)))::integer),
  overall::bigint * overall * overall * 100, overall::integer * 100 + floor(random() * 2000)::integer,
  overall::smallint * 34, overall::smallint * 6,
  pace, shooting, passing, dribbling, defending, physic,
  attacking_crossing, attacking_finishing, attacking_heading_accuracy, attacking_short_passing,
  attacking_volleys, skill_dribbling, skill_curve, skill_fk_accuracy, skill_long_passing,
  skill_ball_control, movement_acceleration, movement_sprint_speed, movement_agility,
  movement_reactions, movement_balance, power_shot_power, power_jumping, power_stamina,
  power_strength, power_long_shots, mentality_aggression, mentality_interceptions,
  mentality_positioning, mentality_vision, mentality_penalties, mentality_composure,
  defending_awareness, defending_standing_tackle, defending_sliding_tackle,
  goalkeeping_diving, goalkeeping_handling, goalkeeping_kicking, goalkeeping_positioning,
  goalkeeping_reflexes, 0, '{}'::jsonb, null, true, now(), now()
from ratings
on conflict (full_name) do nothing;

select primary_position, count(*) as jogadores_brasileiros_livres
from public.players
where nationality_code = 'BR' and team_id is null and is_active
group by primary_position
order by primary_position;
