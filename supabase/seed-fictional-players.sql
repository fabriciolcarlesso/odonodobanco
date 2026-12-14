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
  overall, potential, value_brl, wage_eur, total_stats, base_stats,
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
with position_catalog(position) as (
  values
    ('GK'), ('SW'), ('RWB'), ('RB'), ('RCB'), ('CB'), ('LCB'), ('LB'), ('LWB'),
    ('RDM'), ('CDM'), ('LDM'), ('RM'), ('RCM'), ('CM'), ('LCM'), ('LM'),
    ('RAM'), ('CAM'), ('LAM'), ('RF'), ('CF'), ('LF'), ('RW'), ('RS'), ('ST'), ('LS'), ('LW')
),
raw_scores as (
  select
    player.id as player_id,
    player.primary_position,
    player.overall,
    position_catalog.position,
    case
      when position_catalog.position = 'GK' then
        player.goalkeeping_diving * 0.24 + player.goalkeeping_handling * 0.18
        + player.goalkeeping_kicking * 0.12 + player.goalkeeping_positioning * 0.24
        + player.goalkeeping_reflexes * 0.22
      when position_catalog.position in ('SW','RCB','CB','LCB') then
        player.defending_awareness * 0.25 + player.defending_standing_tackle * 0.22
        + player.defending_sliding_tackle * 0.12 + player.power_strength * 0.18
        + player.attacking_heading_accuracy * 0.13 + player.attacking_short_passing * 0.10
      when position_catalog.position in ('RWB','RB','LB','LWB') then
        player.defending_awareness * 0.18 + player.defending_standing_tackle * 0.16
        + player.defending_sliding_tackle * 0.10 + player.movement_sprint_speed * 0.16
        + player.movement_acceleration * 0.12 + player.attacking_crossing * 0.13
        + player.attacking_short_passing * 0.15
      when position_catalog.position in ('RDM','CDM','LDM') then
        player.mentality_interceptions * 0.22 + player.defending_awareness * 0.18
        + player.attacking_short_passing * 0.18 + player.skill_long_passing * 0.12
        + player.mentality_vision * 0.10 + player.power_stamina * 0.10
        + player.power_strength * 0.10
      when position_catalog.position in ('RCM','CM','LCM') then
        player.attacking_short_passing * 0.20 + player.skill_long_passing * 0.16
        + player.mentality_vision * 0.18 + player.skill_dribbling * 0.15
        + player.power_stamina * 0.11 + player.mentality_interceptions * 0.10
        + player.movement_balance * 0.10
      when position_catalog.position in ('RM','LM') then
        player.movement_acceleration * 0.22 + player.movement_sprint_speed * 0.20
        + player.skill_dribbling * 0.18 + player.attacking_crossing * 0.15
        + player.attacking_short_passing * 0.15 + player.attacking_finishing * 0.10
      when position_catalog.position in ('RAM','CAM','LAM') then
        player.mentality_vision * 0.22 + player.attacking_short_passing * 0.20
        + player.skill_dribbling * 0.18 + player.mentality_positioning * 0.14
        + player.attacking_finishing * 0.12 + player.skill_curve * 0.08
        + player.mentality_composure * 0.06
      when position_catalog.position in ('RF','CF','LF') then
        player.attacking_finishing * 0.22 + player.skill_dribbling * 0.17
        + player.movement_sprint_speed * 0.16 + player.mentality_positioning * 0.15
        + player.power_shot_power * 0.12 + player.attacking_short_passing * 0.10
        + player.mentality_composure * 0.08
      when position_catalog.position in ('RW','LW') then
        player.skill_dribbling * 0.22 + player.movement_acceleration * 0.20
        + player.movement_sprint_speed * 0.18 + player.attacking_crossing * 0.16
        + player.attacking_finishing * 0.13 + player.attacking_short_passing * 0.11
      when position_catalog.position in ('RS','ST','LS') then
        player.attacking_finishing * 0.25 + player.mentality_positioning * 0.20
        + player.power_shot_power * 0.15 + player.attacking_heading_accuracy * 0.12
        + player.power_strength * 0.12 + player.movement_sprint_speed * 0.09
        + player.mentality_composure * 0.07
    end as raw_score
  from public.players as player
  cross join position_catalog
  where player.is_active
),
normalized_scores as (
  select
    player_id,
    primary_position,
    overall,
    position,
    greatest(1, least(overall, round(
      overall + raw_score
      - max(case when position = primary_position then raw_score end) over (partition by player_id)
    )))::smallint as position_score
  from raw_scores
),
ranked_scores as (
  select
    normalized_scores.*,
    row_number() over (
      partition by player_id
      order by position_score desc, (position = primary_position) desc, position
    ) as preference_rank
  from normalized_scores
),
player_position_profiles as (
  select
    player_id,
    jsonb_object_agg(position, position_score) as position_overalls,
    array_agg(position order by position_score desc, (position = primary_position) desc, position)
      filter (
        where (position_score >= greatest(overall - 6, 1) and preference_rank <= 6)
          or position = primary_position
      ) as preferred_positions,
    (array_agg(position order by position_score desc, (position = primary_position) desc, position))[1] as best_position,
    max(position_score) as best_overall
  from ranked_scores
  group by player_id, primary_position, overall
)
update public.players as player
set
  position_overalls = profile.position_overalls,
  positions = profile.preferred_positions,
  best_position = profile.best_position,
  best_overall = profile.best_overall,
  updated_at = now()
from player_position_profiles as profile
where player.id = profile.player_id;
