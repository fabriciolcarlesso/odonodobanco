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
