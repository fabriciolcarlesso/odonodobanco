"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFutbol, faGaugeHigh, faList, faUsers, faXmark } from "@fortawesome/free-solid-svg-icons";
import { createSupabaseClient } from "@/lib/supabase";

type Player = {
  id: string;
  short_name: string;
  age: number;
  height_cm: number;
  weight_kg: number;
  primary_position: string;
  positions: string[];
  position_overalls: Record<string, number>;
  overall: number;
  potential: number;
  value_brl: number;
  wage_eur: number;
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physic: number;
  preferred_foot: string;
  weak_foot: number;
  skill_moves: number;
  attacking_work_rate: string;
  defensive_work_rate: string;
  body_type: string;
  attacking_crossing: number;
  attacking_finishing: number;
  attacking_heading_accuracy: number;
  attacking_short_passing: number;
  attacking_volleys: number;
  skill_dribbling: number;
  skill_curve: number;
  skill_fk_accuracy: number;
  skill_long_passing: number;
  skill_ball_control: number;
  movement_acceleration: number;
  movement_sprint_speed: number;
  movement_agility: number;
  movement_reactions: number;
  movement_balance: number;
  power_shot_power: number;
  power_jumping: number;
  power_stamina: number;
  power_strength: number;
  power_long_shots: number;
  mentality_aggression: number;
  mentality_interceptions: number;
  mentality_positioning: number;
  mentality_vision: number;
  mentality_penalties: number;
  mentality_composure: number;
  defending_awareness: number;
  defending_standing_tackle: number;
  defending_sliding_tackle: number;
  goalkeeping_diving: number;
  goalkeeping_handling: number;
  goalkeeping_kicking: number;
  goalkeeping_positioning: number;
  goalkeeping_reflexes: number;
};

const detailGroups: { label: string; attributes: { label: string; key: keyof Player }[] }[] = [
  { label: "ATAQUE", attributes: [
    { label: "Cruzamento", key: "attacking_crossing" }, { label: "Finalização", key: "attacking_finishing" },
    { label: "Precisão de cabeceio", key: "attacking_heading_accuracy" }, { label: "Passe curto", key: "attacking_short_passing" },
    { label: "Voleios", key: "attacking_volleys" },
  ] },
  { label: "HABILIDADE", attributes: [
    { label: "Drible", key: "skill_dribbling" }, { label: "Curva", key: "skill_curve" },
    { label: "Falta", key: "skill_fk_accuracy" }, { label: "Passe longo", key: "skill_long_passing" },
    { label: "Controle de bola", key: "skill_ball_control" },
  ] },
  { label: "MOVIMENTO", attributes: [
    { label: "Aceleração", key: "movement_acceleration" }, { label: "Velocidade", key: "movement_sprint_speed" },
    { label: "Agilidade", key: "movement_agility" }, { label: "Reações", key: "movement_reactions" },
    { label: "Equilíbrio", key: "movement_balance" },
  ] },
  { label: "FORÇA", attributes: [
    { label: "Potência do chute", key: "power_shot_power" }, { label: "Impulsão", key: "power_jumping" },
    { label: "Fôlego", key: "power_stamina" }, { label: "Força", key: "power_strength" },
    { label: "Chute de longe", key: "power_long_shots" },
  ] },
  { label: "MENTALIDADE", attributes: [
    { label: "Agressividade", key: "mentality_aggression" }, { label: "Interceptações", key: "mentality_interceptions" },
    { label: "Posicionamento", key: "mentality_positioning" }, { label: "Visão", key: "mentality_vision" },
    { label: "Pênaltis", key: "mentality_penalties" }, { label: "Compostura", key: "mentality_composure" },
  ] },
  { label: "DEFESA", attributes: [
    { label: "Consciência defensiva", key: "defending_awareness" }, { label: "Desarme em pé", key: "defending_standing_tackle" },
    { label: "Carrinho", key: "defending_sliding_tackle" },
  ] },
  { label: "GOLEIRO", attributes: [
    { label: "Elasticidade", key: "goalkeeping_diving" }, { label: "Manejo", key: "goalkeeping_handling" },
    { label: "Reposição", key: "goalkeeping_kicking" }, { label: "Posicionamento", key: "goalkeeping_positioning" },
    { label: "Reflexos", key: "goalkeeping_reflexes" },
  ] },
];

const positions = [
  ["GK", "Goleiro"], ["SW", "Líbero"], ["RWB", "Ala direito"], ["RB", "Lateral direito"],
  ["RCB", "Zagueiro direito"], ["CB", "Zagueiro central"], ["LCB", "Zagueiro esquerdo"],
  ["LB", "Lateral esquerdo"], ["LWB", "Ala esquerdo"], ["RDM", "Volante direito"],
  ["CDM", "Volante central"], ["LDM", "Volante esquerdo"], ["RM", "Meia direita"],
  ["RCM", "Meia central direito"], ["CM", "Meia central"], ["LCM", "Meia central esquerdo"],
  ["LM", "Meia esquerda"], ["RAM", "Meia ofensivo direito"], ["CAM", "Meia ofensivo central"],
  ["LAM", "Meia ofensivo esquerdo"], ["RF", "Atacante direito"], ["CF", "Centroavante"],
  ["LF", "Atacante esquerdo"], ["RW", "Ponta direita"], ["RS", "Segundo atacante direito"],
  ["ST", "Atacante central"], ["LS", "Segundo atacante esquerdo"], ["LW", "Ponta esquerda"],
] as const;
const positionAbbreviations: Record<string, string> = {
  GK: "GOL", SW: "LIB", RWB: "AD", RB: "LD", RCB: "ZD", CB: "ZAG", LCB: "ZE", LB: "LE", LWB: "AE",
  RDM: "VLD", CDM: "VOL", LDM: "VLE", RM: "MD", RCM: "MCD", CM: "MC", LCM: "MCE", LM: "ME",
  RAM: "MOD", CAM: "MOC", LAM: "MOE", RF: "ATD", CF: "CA", LF: "ATE", RW: "PD", RS: "SAD",
  ST: "ATA", LS: "SAE", LW: "PE",
};
const positionAbbreviation = (code: string) => positionAbbreviations[code] ?? code;
const playerFilters = [
  ["free-pass", "Passe Livre"],
  ["overall-80", "Overall 80 ou mais"],
  ["potential-85", "Potencial 85 ou mais"],
  ["under-21", "Até 21 anos"],
  ["left-foot", "Canhotos"],
] as const;

const bodyTypeLabels: Record<string, string> = { Lean: "Magro", Normal: "Normal", Stocky: "Robusto" };
const workRateLabels: Record<string, string> = { low: "Baixa", medium: "Média", high: "Alta" };
const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const eurToBrl = 6.2002;
const monthlySalaryFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const compactBrlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 0 });
const monthlySalaryInBrl = (weeklySalaryEur: number) => weeklySalaryEur * 52 / 12 * eurToBrl;
const formatCompactBrl = (amount: number) => `${compactBrlFormatter.format(amount)}${amount > 0 ? "+" : ""}`;

export default function PlayersPage() {
  const router = useRouter();
  const [supabase] = useState(() => {
    try { return createSupabaseClient(); } catch { return null; }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [positionOpen, setPositionOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const positionSelectRef = useRef<HTMLDivElement>(null);
  const filtersSelectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let alive = true;

    async function loadPlayers() {
      const { data, error: queryError } = await client
        .from("players")
        .select("id, short_name, age, height_cm, weight_kg, primary_position, positions, position_overalls, overall, potential, value_brl, wage_eur, pace, shooting, passing, dribbling, defending, physic, preferred_foot, weak_foot, skill_moves, attacking_work_rate, defensive_work_rate, body_type, attacking_crossing, attacking_finishing, attacking_heading_accuracy, attacking_short_passing, attacking_volleys, skill_dribbling, skill_curve, skill_fk_accuracy, skill_long_passing, skill_ball_control, movement_acceleration, movement_sprint_speed, movement_agility, movement_reactions, movement_balance, power_shot_power, power_jumping, power_stamina, power_strength, power_long_shots, mentality_aggression, mentality_interceptions, mentality_positioning, mentality_vision, mentality_penalties, mentality_composure, defending_awareness, defending_standing_tackle, defending_sliding_tackle, goalkeeping_diving, goalkeeping_handling, goalkeeping_kicking, goalkeeping_positioning, goalkeeping_reflexes")
        .is("team_id", null)
        .eq("is_active", true)
        .order("overall", { ascending: false })
        .order("short_name", { ascending: true });
      if (!alive) return;
      if (queryError) setError("Não foi possível carregar os jogadores. Tente novamente em instantes.");
      else setPlayers((data ?? []) as Player[]);
      setLoading(false);
    }

    void client.auth.getSession().then(({ data: { session: current } }) => {
      if (!alive) return;
      if (!current) { router.replace("/"); return; }
      setSession(current);
      void loadPlayers();
    });

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => {
      if (!current) { router.replace("/"); return; }
      setSession(current);
    });

    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase, router]);

  useEffect(() => {
    if (!positionOpen && !filtersOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!positionSelectRef.current?.contains(event.target as Node) && !filtersSelectRef.current?.contains(event.target as Node)) {
        setPositionOpen(false);
        setFiltersOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [positionOpen, filtersOpen]);

  useEffect(() => {
    if (!selectedPlayer) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPlayer(null);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedPlayer]);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.replace("/");
  }

  const filteredPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
    return players.filter((player) => {
      const matchesName = !normalizedSearch || player.short_name.toLocaleLowerCase("pt-BR").includes(normalizedSearch);
      const matchesPosition = selectedPositions.length === 0 || selectedPositions.includes(player.primary_position);
      const matchesSelectedFilters = activeFilters.every((filter) => {
        if (filter === "free-pass") return player.value_brl === 0 && player.wage_eur === 0;
        if (filter === "overall-80") return player.overall >= 80;
        if (filter === "potential-85") return player.potential >= 85;
        if (filter === "under-21") return player.age <= 21;
        if (filter === "left-foot") return player.preferred_foot === "left";
        return true;
      });
      return matchesName && matchesPosition && matchesSelectedFilters;
    });
  }, [players, selectedPositions, search, activeFilters]);
  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filteredPlayers.length / pageSize));
  const activePage = Math.min(page, pageCount);
  const pagePlayers = filteredPlayers.slice((activePage - 1) * pageSize, activePage * pageSize);

  if (!supabase) return <main className="dashboard-loading"><p>Configure a URL e a chave pública do Supabase no arquivo .env.local.</p></main>;

  return (
    <main className={`dashboard-shell ${sidebarOpen ? "" : "sidebar-closed"} ${mobileSidebarOpen ? "mobile-sidebar-open" : ""}`}>
      <aside className="dashboard-sidebar" id="dashboard-sidebar">
        <Link className="dashboard-brand" href="/dashboard" onClick={() => setMobileSidebarOpen(false)}>O DONO<br />DO BANCO</Link>
        <p className="dashboard-nav-label">CLUBE</p>
        <nav className="dashboard-nav" aria-label="Navegação do clube">
          <Link className="dashboard-nav-link" href="/dashboard" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faGaugeHigh} aria-hidden="true" /> Visão geral</Link>
        </nav>
        <p className="dashboard-nav-label dashboard-nav-section-label">MEU TIME</p>
        <nav className="dashboard-nav" aria-label="Meu time">
          <Link className="dashboard-nav-link" href="/escalacao" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faList} aria-hidden="true" /> Escalação</Link>
          <Link className="dashboard-nav-link" href="/dados-do-time" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faFutbol} aria-hidden="true" /> Dados do Time</Link>
        </nav>
        <p className="dashboard-nav-label dashboard-nav-section-label">ELENCO</p>
        <nav className="dashboard-nav" aria-label="Navegação do elenco">
          <Link className="dashboard-nav-link active" href="/jogadores" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faUsers} aria-hidden="true" /> Mercado da Bola</Link>
        </nav>
        <div className="dashboard-sidebar-footer"><span>EST. 2026</span><span>UM TIME. UMA TORCIDA.</span></div>
      </aside>
      {mobileSidebarOpen && <button type="button" className="dashboard-sidebar-backdrop" aria-label="Fechar menu lateral" onClick={() => setMobileSidebarOpen(false)} />}

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <button type="button" className="sidebar-toggle" aria-label={(isMobile ? mobileSidebarOpen : sidebarOpen) ? "Fechar menu lateral" : "Abrir menu lateral"} aria-expanded={isMobile ? mobileSidebarOpen : sidebarOpen} aria-controls="dashboard-sidebar" onClick={() => isMobile ? setMobileSidebarOpen((open) => !open) : setSidebarOpen((open) => !open)}><span/><span/><span/></button>
          <div className="dashboard-account"><span>{session?.user.email}</span><button type="button" className="dashboard-signout" onClick={handleSignOut}>Sair da conta ↗</button></div>
        </header>

        <div className="dashboard-content players-content">
          <section className="players-heading">
            <div><p className="dashboard-eyebrow">MERCADO ABERTO · BRASIL</p><h1>Mercado da Bola</h1><p>Encontre o próximo nome do seu elenco.</p></div>
            <div className="players-count"><strong>{loading ? "—" : filteredPlayers.length}</strong><span>JOGADORES</span></div>
          </section>

          <section className="players-browser" aria-label="Lista de jogadores">
            <div className="player-filters">
              <label className="player-search"><span>Buscar jogador</span><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Digite um nome..." /></label>
              <div className="player-position-filter" ref={positionSelectRef}>
                <span id="player-position-label">Posição</span>
                <button type="button" className="player-position-control" role="combobox" aria-labelledby="player-position-label" aria-haspopup="listbox" aria-controls="player-position-options" aria-expanded={positionOpen} onClick={() => { setPositionOpen((open) => !open); setFiltersOpen(false); }}>
                  <span>{selectedPositions.length === 0 ? "Todas as posições" : `${selectedPositions.length} selecionada${selectedPositions.length === 1 ? "" : "s"}`}</span><span className="select-chevron" aria-hidden="true">⌄</span>
                </button>
                {positionOpen && <div id="player-position-options" className="select-options player-position-options" role="listbox" aria-labelledby="player-position-label" aria-multiselectable="true">
                  <button type="button" role="option" aria-selected={selectedPositions.length === 0} className="select-option player-filter-option" onClick={() => { setSelectedPositions([]); setPage(1); }}><span className="player-filter-check" aria-hidden="true">{selectedPositions.length === 0 ? "✓" : ""}</span>Todas as posições</button>
                  {positions.map(([code, label]) => {
                    const isSelected = selectedPositions.includes(code);
                    return <button key={code} type="button" role="option" aria-selected={isSelected} className="select-option player-filter-option" onClick={() => { setSelectedPositions((current) => isSelected ? current.filter((selected) => selected !== code) : [...current, code]); setPage(1); }}><span className="player-filter-check" aria-hidden="true">{isSelected ? "✓" : ""}</span>{positionAbbreviation(code)} · {label}</button>;
                  })}
                </div>}
              </div>
              <div className="player-position-filter player-multi-filter" ref={filtersSelectRef}>
                <span id="player-filters-label">Filtros</span>
                <button type="button" className="player-position-control" role="combobox" aria-labelledby="player-filters-label" aria-haspopup="listbox" aria-controls="player-filter-options" aria-expanded={filtersOpen} onClick={() => { setFiltersOpen((open) => !open); setPositionOpen(false); }}>
                  <span>{activeFilters.length ? `${activeFilters.length} selecionado${activeFilters.length === 1 ? "" : "s"}` : "Selecionar filtros"}</span><span className="select-chevron" aria-hidden="true">⌄</span>
                </button>
                {filtersOpen && <div id="player-filter-options" className="select-options player-filter-options" role="listbox" aria-labelledby="player-filters-label" aria-multiselectable="true">
                  {playerFilters.map(([value, label]) => {
                    const isSelected = activeFilters.includes(value);
                    return <button key={value} type="button" role="option" aria-selected={isSelected} className="select-option player-filter-option" onClick={() => { setActiveFilters((current) => isSelected ? current.filter((filter) => filter !== value) : [...current, value]); setPage(1); }}><span className="player-filter-check" aria-hidden="true">{isSelected ? "✓" : ""}</span>{label}</button>;
                  })}
                  {activeFilters.length > 0 && <button type="button" className="player-filter-clear" onClick={() => { setActiveFilters([]); setPage(1); }}>Limpar filtros</button>}
                </div>}
              </div>
            </div>

            {error && <p className="status-message status-message-error players-error" role="alert">{error}</p>}
            {loading ? <div className="players-empty-state">Carregando jogadores...</div> : filteredPlayers.length === 0 ? <div className="players-empty-state">Nenhum jogador encontrado com esses filtros.</div> :
              <div className="players-grid">
                {pagePlayers.map((player) => <button className="player-card" key={player.id} type="button" aria-haspopup="dialog" aria-label={`Ver detalhes de ${player.short_name}`} onClick={() => setSelectedPlayer(player)}>
                  <div className="player-card-top"><span className="player-overall">{player.overall}<small>OVR</small></span><div className="player-market-row"><div className="player-market-finances">{player.value_brl === 0 && player.wage_eur === 0 ? <span className="player-free-label">Livre para contratação</span> : <><span>Valor: <strong>{formatCompactBrl(player.value_brl)}</strong></span><span aria-hidden="true">/</span><span>Salário: <strong>{formatCompactBrl(monthlySalaryInBrl(player.wage_eur))}</strong></span></>}</div><span className="player-position">{positionAbbreviation(player.primary_position)}</span></div></div>
                  <h2>{player.short_name}</h2>
                  <p className="player-card-meta">BR · {player.age} anos · {player.preferred_foot === "left" ? "Canhoto" : "Destro"}</p>
                  <div className="player-potential"><span>Potencial</span><strong>{player.potential}</strong></div>
                  <div className="player-attributes" aria-label="Atributos gerais">
                    <span><b>{player.pace}</b>VEL</span><span><b>{player.shooting}</b>FIN</span><span><b>{player.passing}</b>PAS</span>
                    <span><b>{player.dribbling}</b>DRI</span><span><b>{player.defending}</b>DEF</span><span><b>{player.physic}</b>FÍS</span>
                  </div>
                </button>)}
              </div>}
            {!loading && filteredPlayers.length > 0 && pageCount > 1 && <nav className="players-pagination" aria-label="Paginação dos jogadores">
              <button type="button" onClick={() => setPage(activePage - 1)} disabled={activePage === 1}>Anterior</button>
              <span>Página <strong>{activePage}</strong> de <strong>{pageCount}</strong></span>
              <button type="button" onClick={() => setPage(activePage + 1)} disabled={activePage === pageCount}>Próxima</button>
            </nav>}
          </section>
        </div>
      </section>

      {selectedPlayer && <div className="player-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedPlayer(null); }}>
        <section className="player-modal-card" role="dialog" aria-modal="true" aria-labelledby="player-modal-name">
          <div className="player-modal-header">
            <div className="player-modal-rating"><strong>{selectedPlayer.overall}</strong><span>OVERALL</span></div>
            <div className="player-modal-title"><p className="dashboard-eyebrow">BRASIL · {positionAbbreviation(selectedPlayer.primary_position)}</p><h2 id="player-modal-name">{selectedPlayer.short_name}</h2><p>{selectedPlayer.age} anos · {selectedPlayer.height_cm} cm · {selectedPlayer.weight_kg} kg</p></div>
            <button className="player-modal-close" type="button" aria-label="Fechar detalhes" onClick={() => setSelectedPlayer(null)}><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button>
          </div>
          <div className="player-modal-overview">
            <span><strong>{brlFormatter.format(selectedPlayer.value_brl)}</strong> VALOR DE MERCADO</span><span><strong>{monthlySalaryFormatter.format(monthlySalaryInBrl(selectedPlayer.wage_eur))}</strong> SALÁRIO MENSAL</span><span><strong>{selectedPlayer.potential}</strong> POTENCIAL</span><span><strong>{selectedPlayer.weak_foot}★</strong> PÉ RUIM</span><span><strong>{selectedPlayer.skill_moves}★</strong> HABILIDADES</span><span><strong>{selectedPlayer.preferred_foot === "left" ? "Esquerdo" : "Direito"}</strong> PÉ</span>
          </div>
          <div className="player-modal-main-stats">
            {[ ["Ritmo", selectedPlayer.pace], ["Finalização", selectedPlayer.shooting], ["Passe", selectedPlayer.passing], ["Drible", selectedPlayer.dribbling], ["Defesa", selectedPlayer.defending], ["Físico", selectedPlayer.physic], ["Energia", "—"] ].map(([label, score]) => <div key={label} className="player-modal-main-stat"><span>{label}</span><strong>{score}</strong></div>)}
          </div>
          <div className="player-modal-details">
            {detailGroups.map((group) => <section className="player-detail-group" key={group.label}>
              <h3>{group.label}</h3>
              {group.attributes.map((attribute) => {
                const score = selectedPlayer[attribute.key];
                return <div className="player-detail-row" key={attribute.key}><span>{attribute.label}</span><strong>{typeof score === "number" ? score : "—"}</strong></div>;
              })}
            </section>)}
          </div>
          <section className="player-preferred-positions" aria-labelledby="player-preferred-positions-title">
            <h3 id="player-preferred-positions-title">POSIÇÕES PREFERIDAS</h3>
            <div>{selectedPlayer.positions.slice(0, 6).map((code) => <span className={code === selectedPlayer.primary_position ? "preferred-position-primary" : ""} key={code}><strong>{positionAbbreviation(code)}</strong> · {positions.find(([positionCode]) => positionCode === code)?.[1] ?? code}<b>{selectedPlayer.position_overalls[code] ?? "—"}</b></span>)}</div>
          </section>
          <div className="player-modal-footnote">
            <span className="player-info-tip" tabIndex={0} aria-label={`Tipo físico ${bodyTypeLabels[selectedPlayer.body_type] ?? selectedPlayer.body_type}. ${selectedPlayer.body_type === "Lean" ? "Constituição física mais esguia." : selectedPlayer.body_type === "Stocky" ? "Constituição física mais robusta." : "Constituição física equilibrada."}`} data-tooltip={selectedPlayer.body_type === "Lean" ? "Constituição física mais esguia." : selectedPlayer.body_type === "Stocky" ? "Constituição física mais robusta." : "Constituição física equilibrada."}>Tipo Físico: {bodyTypeLabels[selectedPlayer.body_type] ?? selectedPlayer.body_type}</span>
            <span aria-hidden="true">|</span>
            <span className="player-info-tip" tabIndex={0} aria-label={`Dedicação no ataque ${workRateLabels[selectedPlayer.attacking_work_rate]}. ${selectedPlayer.attacking_work_rate === "high" ? "Tende a participar bastante das ações de ataque." : selectedPlayer.attacking_work_rate === "low" ? "Tende a participar menos das ações de ataque." : "Participa das ações de ataque com frequência moderada."}`} data-tooltip={selectedPlayer.attacking_work_rate === "high" ? "Tende a participar bastante das ações de ataque." : selectedPlayer.attacking_work_rate === "low" ? "Tende a participar menos das ações de ataque." : "Participa das ações de ataque com frequência moderada."}>Dedicação no Ataque: {workRateLabels[selectedPlayer.attacking_work_rate]}</span>
            <span aria-hidden="true">/</span>
            <span className="player-info-tip" tabIndex={0} aria-label={`Dedicação na defesa ${workRateLabels[selectedPlayer.defensive_work_rate]}. ${selectedPlayer.defensive_work_rate === "high" ? "Tende a participar bastante das ações defensivas." : selectedPlayer.defensive_work_rate === "low" ? "Tende a participar menos das ações defensivas." : "Participa das ações defensivas com frequência moderada."}`} data-tooltip={selectedPlayer.defensive_work_rate === "high" ? "Tende a participar bastante das ações defensivas." : selectedPlayer.defensive_work_rate === "low" ? "Tende a participar menos das ações defensivas." : "Participa das ações defensivas com frequência moderada."}>Dedicação na Defesa: {workRateLabels[selectedPlayer.defensive_work_rate]}</span>
          </div>
        </section>
      </div>}
    </main>
  );
}
