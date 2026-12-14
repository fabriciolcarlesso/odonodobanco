-- A player's primary position is the reference rating. Other positions may
-- match it, but must not receive a higher overall score.
with adjusted_scores as (
  select
    player.id as player_id,
    player.primary_position,
    player.overall,
    player.positions as current_positions,
    entry.key as position,
    case
      when entry.key = player.primary_position then player.overall
      else greatest(
        1,
        least(
          player.overall,
          entry.value::integer - greatest(coalesce(player.best_overall, player.overall) - player.overall, 0)
        )
      )
    end::smallint as position_score
  from public.players as player
  cross join lateral jsonb_each_text(player.position_overalls) as entry(key, value)
  where player.is_active
),
profiles as (
  select
    adjusted_scores.player_id,
    jsonb_object_agg(position, position_score) as position_overalls,
    array_agg(position order by position_score desc, (position = primary_position) desc, position)
      filter (where position = any(current_positions)) as positions
  from adjusted_scores
  group by player_id
)
update public.players as player
set
  position_overalls = profiles.position_overalls,
  positions = profiles.positions,
  best_position = player.primary_position,
  best_overall = player.overall,
  updated_at = now()
from profiles
where player.id = profiles.player_id;
