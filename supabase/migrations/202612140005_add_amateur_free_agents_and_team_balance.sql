alter table public.teams
  add column if not exists balance_brl bigint not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'teams_balance_brl_nonnegative'
      and conrelid = 'public.teams'::regclass
  ) then
    alter table public.teams
      add constraint teams_balance_brl_nonnegative check (balance_brl >= 0);
  end if;
end $$;

comment on column public.teams.balance_brl is
  'Saldo atual do time armazenado em reais (BRL). Novos times começam com saldo zero.';

with positions(position, position_order) as (
  values
    ('GK', 1), ('SW', 2), ('RWB', 3), ('RB', 4), ('RCB', 5), ('CB', 6), ('LCB', 7),
    ('LB', 8), ('LWB', 9), ('RDM', 10), ('CDM', 11), ('LDM', 12), ('RM', 13),
    ('RCM', 14), ('CM', 15), ('LCM', 16), ('LM', 17), ('RAM', 18), ('CAM', 19),
    ('LAM', 20), ('RF', 21), ('CF', 22), ('LF', 23), ('RW', 24), ('RS', 25),
    ('ST', 26), ('LS', 27), ('LW', 28)
),
cohorts(cohort) as (
  values (1), (2), (3), (4), (5)
),
named as (
  select
    positions.position,
    positions.position_order,
    cohorts.cohort,
    (array[
      'José','Miguel','Bernardo','Lorenzo','Joaquim','Bento','Antônio','Francisco',
      'Vicente','Tomás','Benjamin','Augusto','Otávio','Yuri','Luan','Kauã','Wesley',
      'Alex','Alan','Fábio','Rodrigo','Marcelo','Cristiano','Everton','Patrick','Ícaro',
      'Raul','Jean'
    ])[((positions.position_order - 1 + (cohorts.cohort - 1) * 5) % 28) + 1] as first_name,
    (array['Almeida','Ferreira','Pereira','Costa','Ribeiro'])[cohorts.cohort] as last_name,
    case cohorts.cohort
      when 1 then 17 + (positions.position_order % 4)
      when 2 then 18 + (positions.position_order % 3)
      when 3 then 34 + (positions.position_order % 5)
      when 4 then 36 + (positions.position_order % 4)
      else 38 + (positions.position_order % 3)
    end::smallint as age,
    case when positions.position in ('GK','SW','RCB','CB','LCB')
      then 183 + (positions.position_order % 9)
      else 164 + (positions.position_order % 18)
    end::smallint as height_cm,
    case when positions.position in ('GK','SW','RCB','CB','LCB')
      then 75 + (positions.position_order % 12)
      else 58 + (positions.position_order % 20)
    end::smallint as weight_kg,
    (case cohorts.cohort when 1 then 19 when 2 then 23 when 3 then 28 when 4 then 25 else 21 end
      + positions.position_order % 5)::smallint as base_rating,
    case
      when positions.position in ('ST','LS','RS','CF','LF','RF','LW','RW') then 4
      when positions.position in ('CAM','LAM','RAM') then 3
      when positions.position in ('CM','LCM','RCM','CDM','LDM','RDM','LM','RM') then 1
      when positions.position = 'GK' then -10
      else -3
    end as attack_bonus,
    case
      when positions.position in ('SW','RWB','RB','RCB','CB','LCB','LB','LWB') then 4
      when positions.position in ('CDM','LDM','RDM') then 3
      when positions.position in ('CM','LCM','RCM') then 1
      when positions.position = 'GK' then -12
      else -4
    end as defense_bonus,
    case
      when positions.position in ('RWB','RB','LB','LWB','RM','LM','LW','RW') then 4
      when positions.position = 'GK' then -10
      when positions.position in ('SW','RCB','CB','LCB') then -1
      else 1
    end as speed_bonus,
    case
      when positions.position in ('CAM','LAM','RAM','CM','LCM','RCM','CDM','LDM','RDM','LM','RM') then 4
      when positions.position in ('ST','LS','RS','CF','LF','RF','LW','RW') then 3
      when positions.position = 'GK' then -8
      else -2
    end as technique_bonus,
    case
      when positions.position in ('SW','RCB','CB','LCB','RWB','RB','LB','LWB') then 4
      when positions.position in ('ST','LS','RS','CF') then 3
      when positions.position = 'GK' then 1
      else 0
    end as physical_bonus
  from positions cross join cohorts
),
ratings as (
  select named.*,
    greatest(1, least(45, base_rating + speed_bonus))::smallint as pace,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as shooting,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as passing,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as dribbling,
    greatest(1, least(45, base_rating + defense_bonus))::smallint as defending,
    greatest(1, least(45, base_rating + physical_bonus))::smallint as physic,
    greatest(1, least(45, base_rating + technique_bonus + speed_bonus))::smallint as attacking_crossing,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as attacking_finishing,
    greatest(1, least(45, base_rating + physical_bonus))::smallint as attacking_heading_accuracy,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as attacking_short_passing,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as attacking_volleys,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as skill_dribbling,
    greatest(1, least(45, base_rating + technique_bonus - 2))::smallint as skill_curve,
    greatest(1, least(45, base_rating + technique_bonus - 3))::smallint as skill_fk_accuracy,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as skill_long_passing,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as skill_ball_control,
    greatest(1, least(45, base_rating + speed_bonus + 1))::smallint as movement_acceleration,
    greatest(1, least(45, base_rating + speed_bonus))::smallint as movement_sprint_speed,
    greatest(1, least(45, base_rating + speed_bonus))::smallint as movement_agility,
    base_rating::smallint as movement_reactions,
    base_rating::smallint as movement_balance,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as power_shot_power,
    greatest(1, least(45, base_rating + physical_bonus))::smallint as power_jumping,
    greatest(1, least(45, base_rating + physical_bonus))::smallint as power_stamina,
    greatest(1, least(45, base_rating + physical_bonus))::smallint as power_strength,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as power_long_shots,
    greatest(1, least(45, base_rating + defense_bonus))::smallint as mentality_aggression,
    greatest(1, least(45, base_rating + defense_bonus))::smallint as mentality_interceptions,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as mentality_positioning,
    greatest(1, least(45, base_rating + technique_bonus))::smallint as mentality_vision,
    greatest(1, least(45, base_rating + attack_bonus))::smallint as mentality_penalties,
    base_rating::smallint as mentality_composure,
    greatest(1, least(45, base_rating + defense_bonus))::smallint as defending_awareness,
    greatest(1, least(45, base_rating + defense_bonus))::smallint as defending_standing_tackle,
    greatest(1, least(45, base_rating + defense_bonus - 2))::smallint as defending_sliding_tackle,
    (case when position = 'GK' then least(45, base_rating + 5) else 6 end)::smallint as goalkeeping_diving,
    (case when position = 'GK' then least(45, base_rating + 4) else 6 end)::smallint as goalkeeping_handling,
    (case when position = 'GK' then least(45, base_rating + 2) else 6 end)::smallint as goalkeeping_kicking,
    (case when position = 'GK' then least(45, base_rating + 4) else 6 end)::smallint as goalkeeping_positioning,
    (case when position = 'GK' then least(45, base_rating + 5) else 6 end)::smallint as goalkeeping_reflexes
  from named
)
insert into public.players (
  team_id, first_name, last_name, common_name, short_name, full_name, gender,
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
  null, first_name, last_name, null, first_name || ' ' || last_name,
  first_name || ' ' || last_name, 'male', true, 'Brasil', 'BR',
  (current_date - make_interval(years => age::integer))::date,
  age, height_cm, weight_kg, null, position, array[position], position, base_rating,
  jsonb_build_object(position, base_rating),
  case when position_order % 2 = 0 then 'right' else 'left' end,
  case when cohort % 2 = 0 then 2 else 1 end,
  case when cohort % 2 = 0 then 2 else 1 end,
  1, 'low', 'low', 'Normal', 2, false, '{}'::text[], '{}'::text[],
  base_rating,
  case when cohort <= 2 then least(50, base_rating + 12) else base_rating end,
  0, 0, base_rating * 34, base_rating * 6,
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
