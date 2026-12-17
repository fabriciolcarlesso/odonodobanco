alter table public.team_lineups
  drop constraint if exists team_lineups_formation_check;

alter table public.team_lineups
  add constraint team_lineups_formation_check
  check (formation in ('4-3-3', '4-4-2', '4-2-3-1', '3-5-2', 'Personalizado'));
