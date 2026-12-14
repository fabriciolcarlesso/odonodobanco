-- Recalculate position ratings for the amateur free agents using their attributes.
-- Keep the primary position at the player's overall and show up to six suitable roles.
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
    and player.is_fictional
    and player.nationality_code = 'BR'
    and player.team_id is null
    and player.value_brl = 0
    and player.wage_eur = 0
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
where player.id = profile.player_id
  and player.is_fictional
  and player.nationality_code = 'BR'
  and player.team_id is null
  and player.value_brl = 0
  and player.wage_eur = 0;
