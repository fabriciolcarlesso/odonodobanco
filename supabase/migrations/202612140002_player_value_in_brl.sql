alter table public.players
  rename column value_eur to value_brl;

comment on column public.players.value_brl is
  'Valor de mercado fictício do jogador armazenado em reais (BRL).';
