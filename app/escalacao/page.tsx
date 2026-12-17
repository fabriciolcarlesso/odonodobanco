"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFutbol, faGaugeHigh, faList, faUsers, faXmark } from "@fortawesome/free-solid-svg-icons";
import { createSupabaseClient } from "@/lib/supabase";

type Team = { id: string; name: string; primary_color: string };
type Player = {
  id: string;
  short_name: string;
  primary_position: string;
  positions: string[];
  position_overalls: Record<string, number>;
  overall: number;
};
type StandardFormation = "4-3-3" | "4-4-2" | "3-5-2";
type FormationName = StandardFormation | "Personalizado";
type Lineup = Record<string, string>;
type CellPosition = { column: number; row: number };
type LineupSnapshot = { players: Lineup; positions: Record<string, CellPosition>; roles?: Record<string, string>; baseFormation: StandardFormation };
type SavedLineup = LineupSnapshot & { custom?: LineupSnapshot };
type FieldSlot = { id: string; label: string; positions: string[]; x: number; y: number };
type PendingPositionChoice = { slotId?: string; playerId?: string; cell: CellPosition; choices: string[]; action: "move" | "place" | "select" };
const GOALKEEPER_CELL: CellPosition = { column: 0, row: 2 };
const isRestrictedCell = (cell: CellPosition) =>
  (cell.column === 0 && [0, 1, 4].includes(cell.row)) ||
  (cell.column === 7 && [0, 1, 2, 3, 4].includes(cell.row));

function defaultCellPosition(slot: FieldSlot, formation: StandardFormation): CellPosition {
  if (slot.id === "gk") return GOALKEEPER_CELL;
  const roleCells: Record<string, CellPosition> = {
    lb: { column: 1, row: 0 },
    "cb-left": { column: 1, row: 1 },
    "cb-center": { column: 1, row: 2 },
    "cb-right": { column: 1, row: 3 },
    rb: { column: 1, row: 4 },
    cdm: { column: 2, row: 2 },
    "dm-left": { column: 2, row: 1 },
    "dm-right": { column: 2, row: 3 },
    "cm-left": { column: 3, row: 1 },
    "cm-center": { column: 4, row: 2 },
    "cm-right": { column: 3, row: 3 },
    "am-left": { column: 5, row: 1 },
    cam: { column: 5, row: 2 },
    "am-right": { column: 5, row: 3 },
    st: { column: 6, row: 2 },
    "st-left": { column: 6, row: 1 },
    "st-right": { column: 6, row: 3 },
    lw: { column: 5, row: 0 },
    rw: { column: 5, row: 4 },
    lm: { column: 3, row: 0 },
    rm: { column: 3, row: 4 },
  };
  if (roleCells[slot.id]) return roleCells[slot.id];
  return {
    column: Math.min(7, Math.max(0, Math.floor((100 - slot.y) / 12.5))),
    row: Math.min(4, Math.max(0, Math.floor(slot.x / 20))),
  };
}

const formations: Record<StandardFormation, FieldSlot[]> = {
  "4-3-3": [
    { id: "gk", label: "GOL", positions: ["GK"], x: 50, y: 91 },
    { id: "lb", label: "LE", positions: ["LB", "LWB"], x: 12, y: 73 },
    { id: "cb-left", label: "ZAG", positions: ["LCB", "CB"], x: 37, y: 74 },
    { id: "cb-right", label: "ZAG", positions: ["RCB", "CB"], x: 63, y: 74 },
    { id: "rb", label: "LD", positions: ["RB", "RWB"], x: 88, y: 73 },
    { id: "cdm", label: "VOL", positions: ["CDM", "RDM", "LDM"], x: 50, y: 54 },
    { id: "cm-left", label: "MC", positions: ["LCM", "CM", "RCM"], x: 35, y: 40 },
    { id: "cm-right", label: "MC", positions: ["RCM", "CM", "LCM"], x: 65, y: 40 },
    { id: "lw", label: "PE", positions: ["LW", "LM", "LF"], x: 14, y: 18 },
    { id: "st", label: "ATA", positions: ["ST", "CF", "RS", "LS"], x: 50, y: 12 },
    { id: "rw", label: "PD", positions: ["RW", "RM", "RF"], x: 86, y: 18 },
  ],
  "4-4-2": [
    { id: "gk", label: "GOL", positions: ["GK"], x: 50, y: 91 },
    { id: "lb", label: "LE", positions: ["LB", "LWB"], x: 12, y: 73 },
    { id: "cb-left", label: "ZAG", positions: ["LCB", "CB"], x: 37, y: 74 },
    { id: "cb-right", label: "ZAG", positions: ["RCB", "CB"], x: 63, y: 74 },
    { id: "rb", label: "LD", positions: ["RB", "RWB"], x: 88, y: 73 },
    { id: "lm", label: "ME", positions: ["LM", "LW", "LAM"], x: 13, y: 48 },
    { id: "cm-left", label: "MC", positions: ["LCM", "CM", "RCM"], x: 38, y: 49 },
    { id: "cm-right", label: "MC", positions: ["RCM", "CM", "LCM"], x: 62, y: 49 },
    { id: "rm", label: "MD", positions: ["RM", "RW", "RAM"], x: 87, y: 48 },
    { id: "st-left", label: "ATA", positions: ["ST", "CF", "LS", "RS"], x: 36, y: 21 },
    { id: "st-right", label: "ATA", positions: ["ST", "CF", "RS", "LS"], x: 64, y: 21 },
  ],
  "3-5-2": [
    { id: "gk", label: "GOL", positions: ["GK"], x: 50, y: 91 },
    { id: "cb-left", label: "ZE", positions: ["LCB", "CB"], x: 24, y: 73 },
    { id: "cb-center", label: "ZAG/LIB", positions: ["CB", "SW"], x: 50, y: 76 },
    { id: "cb-right", label: "ZD", positions: ["RCB", "CB"], x: 76, y: 73 },
    { id: "lm", label: "ALA", positions: ["LWB", "LB", "LM"], x: 10, y: 50 },
    { id: "cm-left", label: "MC", positions: ["LCM", "CM", "CDM"], x: 34, y: 51 },
    { id: "cm-center", label: "MC", positions: ["CM", "CDM", "CAM"], x: 50, y: 46 },
    { id: "cm-right", label: "MC", positions: ["RCM", "CM", "CDM"], x: 66, y: 51 },
    { id: "rm", label: "ALA", positions: ["RWB", "RB", "RM"], x: 90, y: 50 },
    { id: "st-left", label: "ATA", positions: ["ST", "CF", "LS", "RS"], x: 36, y: 20 },
    { id: "st-right", label: "ATA", positions: ["ST", "CF", "RS", "LS"], x: 64, y: 20 },
  ],
};

const defaultRolesByFormation: Partial<Record<StandardFormation, Record<string, string>>> = {
  "4-3-3": {
    gk: "GK", lb: "LB", "cb-left": "LCB", "cb-right": "RCB", rb: "RB",
    cdm: "CDM", "cm-left": "LCM", "cm-right": "RCM", lw: "LW", st: "CF", rw: "RW",
  },
  "3-5-2": {
    gk: "GK", "cb-left": "LCB", "cb-center": "CB", "cb-right": "RCB",
    lm: "LWB", "cm-left": "RDM", "cm-center": "CM", "cm-right": "LDM", rm: "RWB",
    "st-left": "LF", "st-right": "RF",
  },
  "4-4-2": {
    gk: "GK", lb: "LB", "cb-left": "LCB", "cb-right": "RCB", rb: "RB",
    lm: "LM", "cm-left": "LCM", "cm-right": "RCM", rm: "RM", "st-left": "LF", "st-right": "RF",
  },
};
const defaultRolesForFormation = (formation: StandardFormation) => defaultRolesByFormation[formation] ?? {};

const abbreviations: Record<string, string> = {
  GK: "GOL", SW: "LIB", RWB: "AD", RB: "LD", RCB: "ZD", CB: "ZAG", LCB: "ZE", LB: "LE", LWB: "AE",
  RDM: "VLD", CDM: "VOL", LDM: "VLE", RM: "MD", RCM: "MCD", CM: "MC", LCM: "MCE", LM: "ME",
  RAM: "MOD", CAM: "MOC", LAM: "MOE", RF: "ATD", CF: "CA", LF: "ATE", RW: "PD", RS: "SAD", ST: "ATA", LS: "SAE", LW: "PE",
};
const positionNames: Record<string, string> = {
  GK: "Goleiro", SW: "Líbero", RWB: "Ala direito", RB: "Lateral direito", RCB: "Zagueiro direito", CB: "Zagueiro central", LCB: "Zagueiro esquerdo", LB: "Lateral esquerdo", LWB: "Ala esquerdo",
  RDM: "Volante direito", CDM: "Volante central", LDM: "Volante esquerdo", RM: "Meia direita", RCM: "Meia central direito", CM: "Meia central", LCM: "Meia central esquerdo", LM: "Meia esquerda",
  RAM: "Meia ofensivo direito", CAM: "Meia ofensivo central", LAM: "Meia ofensivo esquerdo", RF: "Atacante direito", CF: "Centroavante", LF: "Atacante esquerdo", RW: "Ponta direita", RS: "Segundo atacante direito", ST: "Atacante central", LS: "Segundo atacante esquerdo", LW: "Ponta esquerda",
};
const quadrantPositions: Record<string, string[]> = {
  "0,2": ["GK"],
  "1,0": ["LB"], "1,1": ["LCB"], "1,2": ["CB", "SW"], "1,3": ["RCB"], "1,4": ["RB"],
  "2,0": ["LB", "LWB"], "2,1": ["RDM"], "2,2": ["CDM"], "2,3": ["LDM"], "2,4": ["RB", "RWB"],
  "3,0": ["LWB", "LM"], "3,1": ["RDM", "LCM"], "3,2": ["CDM", "CM"], "3,3": ["LDM", "RCM"], "3,4": ["RWB", "RM"],
  "4,0": ["LM"], "4,1": ["LCM"], "4,2": ["CM"], "4,3": ["RCM"], "4,4": ["RM"],
  "5,0": ["LW"], "5,1": ["LAM", "LS"], "5,2": ["CAM", "ST"], "5,3": ["RAM", "RS"], "5,4": ["RW"],
  "6,1": ["LF"], "6,2": ["CF", "ST"], "6,3": ["RF"], "6,0": ["LW"], "6,4": ["RW"],
};
const positionOptionsForCell = (cell: CellPosition) => quadrantPositions[`${cell.column},${cell.row}`] ?? [];
function normalizeSavedPositions(savedPositions: Record<string, CellPosition>, formation: StandardFormation) {
  const normalized: Record<string, CellPosition> = { gk: GOALKEEPER_CELL };
  const occupied = new Set([`${GOALKEEPER_CELL.column},${GOALKEEPER_CELL.row}`]);
  const fieldSlots = formations[formation].filter((slot) => slot.id !== "gk");
  const savedRows = fieldSlots
    .map((slot) => savedPositions[slot.id])
    .filter((position) => position && Number.isInteger(position.row) && position.row >= 0 && position.row <= 4)
    .map((position) => position.row);
  const mostCommonRowCount = Math.max(0, ...[0, 1, 2, 3, 4].map((row) => savedRows.filter((savedRow) => savedRow === row).length));
  const savedLayoutIsCollapsed = savedRows.length >= 6 && mostCommonRowCount / savedRows.length >= 0.7;
  const allAvailableCells = Object.keys(quadrantPositions).map((key) => {
    const [column, row] = key.split(",").map(Number);
    return { column, row };
  });
  for (const slot of formations[formation]) {
    if (slot.id === "gk") continue;
    const savedPosition = savedLayoutIsCollapsed ? undefined : savedPositions[slot.id];
    const candidates = [savedPosition, defaultCellPosition(slot, formation), ...allAvailableCells];
    const position = candidates.find((candidate) => candidate && !isRestrictedCell(candidate) && positionOptionsForCell(candidate).length > 0 && !occupied.has(`${candidate.column},${candidate.row}`));
    if (!position) continue;
    normalized[slot.id] = position;
    occupied.add(`${position.column},${position.row}`);
  }
  return normalized;
}

const standardFormationNames = Object.keys(formations) as StandardFormation[];
const formationNames: FormationName[] = [...standardFormationNames, "Personalizado"];

export default function LineupPage() {
  const router = useRouter();
  const [supabase] = useState(() => {
    try { return createSupabaseClient(); } catch { return null; }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [formation, setFormation] = useState<FormationName>("4-3-3");
  const [baseFormation, setBaseFormation] = useState<StandardFormation>("4-3-3");
  const [lineup, setLineup] = useState<Lineup>({});
  const [slotPositions, setSlotPositions] = useState<Record<string, CellPosition>>({});
  const [slotRoles, setSlotRoles] = useState<Record<string, string>>({});
  const [customLineup, setCustomLineup] = useState<LineupSnapshot | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [formationOpen, setFormationOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState<FieldSlot | null>(null);
  const [pendingPositionChoice, setPendingPositionChoice] = useState<PendingPositionChoice | null>(null);
  const formationRef = useRef<HTMLDivElement>(null);
  const pitchRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ source: "slot" | "roster"; slotId: string; playerId: string; pointerId: number; startX: number; startY: number; moved: boolean } | null>(null);
  const globalPointerHandlersRef = useRef({ move: (_event: PointerEvent) => {}, up: (_event: PointerEvent) => {}, cancel: (_event: PointerEvent) => {}, mouseMove: (_event: MouseEvent) => {}, mouseUp: (_event: MouseEvent) => {} });
  const suppressClickRef = useRef(false);
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{ slotId: string; playerId: string; left: number; top: number } | null>(null);

  useEffect(() => {
    const move = (event: PointerEvent) => globalPointerHandlersRef.current.move(event);
    const up = (event: PointerEvent) => globalPointerHandlersRef.current.up(event);
    const cancel = (event: PointerEvent) => globalPointerHandlersRef.current.cancel(event);
    const mouseMove = (event: MouseEvent) => globalPointerHandlersRef.current.mouseMove(event);
    const mouseUp = (event: MouseEvent) => globalPointerHandlersRef.current.mouseUp(event);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("mousemove", mouseMove);
    window.addEventListener("mouseup", mouseUp);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("mouseup", mouseUp);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!mobileSidebarOpen && !activeSlot) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileSidebarOpen(false);
        setActiveSlot(null);
      }
    };
    const previousOverflow = document.body.style.overflow;
    if (mobileSidebarOpen || activeSlot) document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileSidebarOpen, activeSlot]);

  useEffect(() => {
    if (!formationOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!formationRef.current?.contains(event.target as Node)) setFormationOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [formationOpen]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let alive = true;
    async function load(sessionValue: Session | null) {
      if (!sessionValue) { router.replace("/"); return; }
      setSession(sessionValue);
      const { data: teamData, error: teamError } = await client.from("teams").select("id, name, primary_color").eq("user_id", sessionValue.user.id).maybeSingle();
      if (!alive) return;
      if (teamError) {
        setMessage("Não foi possível carregar os dados do time.");
        setLoading(false);
        return;
      }
      if (!teamData) { setLoading(false); return; }
      setTeam(teamData as Team);
      const [playersResult, lineupResult] = await Promise.all([
        client.from("players").select("id, short_name, primary_position, positions, position_overalls, overall").eq("team_id", teamData.id).eq("is_active", true).order("overall", { ascending: false }),
        client.from("team_lineups").select("formation, lineup").eq("team_id", teamData.id).maybeSingle(),
      ]);
      if (!alive) return;
      if (playersResult.error) setMessage("Não foi possível carregar o elenco do time.");
      else setPlayers((playersResult.data ?? []) as Player[]);
      if (lineupResult.error) setMessage("A formação ainda não está disponível. Confira se a migration da escalação foi aplicada.");
      else if (lineupResult.data) {
        const savedLineup = (lineupResult.data.lineup ?? {}) as Lineup | SavedLineup;
        const hasStructuredLineup = "players" in savedLineup && typeof savedLineup.players === "object" && savedLineup.players !== null;
        const selectedFormation = lineupResult.data.formation as FormationName;
        const storedBaseFormation = hasStructuredLineup ? (savedLineup as SavedLineup).baseFormation : undefined;
        const loadedBaseFormation = selectedFormation === "Personalizado"
          ? storedBaseFormation && standardFormationNames.includes(storedBaseFormation) ? storedBaseFormation : "4-3-3"
          : standardFormationNames.includes(selectedFormation as StandardFormation) ? selectedFormation as StandardFormation : "4-3-3";
        if (selectedFormation === "Personalizado") {
          setFormation("Personalizado");
          setBaseFormation(loadedBaseFormation);
        } else if (standardFormationNames.includes(selectedFormation as StandardFormation)) {
          setFormation(selectedFormation);
          setBaseFormation(loadedBaseFormation);
        }
        if (hasStructuredLineup) {
          const saved = savedLineup as SavedLineup;
          const loadedPlayers = saved.players as Lineup;
          const storedPositions = saved.positions ?? {};
          const loadedPositions = selectedFormation === "Personalizado" ? normalizeSavedPositions(storedPositions, loadedBaseFormation) : {};
          const loadedRoles = { ...defaultRolesForFormation(loadedBaseFormation), ...(saved.roles ?? {}) };
          setLineup(loadedPlayers);
          setSlotPositions(loadedPositions);
          setSlotRoles(loadedRoles);
          const activeSnapshot: LineupSnapshot = { players: loadedPlayers, positions: loadedPositions, roles: loadedRoles, baseFormation: loadedBaseFormation };
          const storedCustom = saved.custom;
          setCustomLineup(storedCustom
            ? { ...storedCustom, roles: storedCustom.roles ?? {}, positions: storedCustom.positions ?? {} }
            : selectedFormation === "Personalizado" ? activeSnapshot : null);
        } else {
          const legacyLineup = savedLineup as Lineup;
          const legacyRoles = defaultRolesForFormation(loadedBaseFormation);
          setLineup(legacyLineup);
          setSlotRoles(legacyRoles);
          setCustomLineup(selectedFormation === "Personalizado"
            ? { players: legacyLineup, positions: {}, roles: legacyRoles, baseFormation: loadedBaseFormation }
            : null);
        }
      }
      setLoading(false);
    }

    void client.auth.getSession().then(({ data }) => { void load(data.session); });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => {
      if (!current) router.replace("/");
      else setSession(current);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase, router]);

  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players]);
  const assignedPlayerIds = Object.values(lineup);
  const slots = formations[baseFormation];

  function roleSlotForCell(cell: CellPosition, preferredSlotId?: string): FieldSlot | undefined {
    const positions = positionOptionsForCell(cell);
    const candidates = slots.filter((slot) => slot.positions.some((position) => positions.includes(position)));
    return candidates.find((slot) => slot.id === preferredSlotId) ?? candidates[0];
  }

  function playerAtCell(cell: CellPosition, exceptSlotId?: string) {
    return slots.find((fieldSlot) => {
      if (fieldSlot.id === exceptSlotId || !lineup[fieldSlot.id]) return false;
      const position = slotPositions[fieldSlot.id] ?? defaultCellPosition(fieldSlot, baseFormation);
      return position.column === cell.column && position.row === cell.row;
    });
  }

  function displayRole(slot: FieldSlot, position: CellPosition) {
    const positions = positionOptionsForCell(position);
    const selected = slotRoles[slot.id];
    if (selected && positions.includes(selected)) return abbreviations[selected] ?? selected;
    return positions.length ? positions.map((code) => abbreviations[code] ?? code).join("/") : slot.label;
  }

  function positionsForCell(position: CellPosition) { return positionOptionsForCell(position); }

  async function persistLineup(nextFormation: FormationName, nextLineup: Lineup, nextPositions = slotPositions, nextBaseFormation = baseFormation, nextRoles = slotRoles, nextCustomLineup = customLineup) {
    if (!supabase || !team) return;
    setSaving(true);
    setMessage("");
    const savedLineup: SavedLineup = { players: nextLineup, positions: nextPositions, roles: nextRoles, baseFormation: nextBaseFormation, ...(nextCustomLineup ? { custom: nextCustomLineup } : {}) };
    const { error } = await supabase.from("team_lineups").upsert({ team_id: team.id, formation: nextFormation, lineup: savedLineup, updated_at: new Date().toISOString() }, { onConflict: "team_id" });
    setSaving(false);
    if (error) setMessage("Não foi possível salvar a escalação. Tente novamente.");
    else setMessage("Escalação salva.");
  }

  function handleFormation(nextFormation: FormationName) {
    if (nextFormation === "Personalizado") {
      const snapshot = customLineup ?? { players: lineup, positions: slotPositions, roles: slotRoles, baseFormation };
      setFormation(nextFormation);
      setBaseFormation(snapshot.baseFormation);
      setLineup(snapshot.players);
      setSlotPositions(snapshot.positions);
      setSlotRoles(snapshot.roles ?? {});
      setCustomLineup(snapshot);
      setFormationOpen(false);
      void persistLineup(nextFormation, snapshot.players, snapshot.positions, snapshot.baseFormation, snapshot.roles ?? {}, snapshot);
      return;
    }
    const validSlotIds = new Set(formations[nextFormation].map((slot) => slot.id));
    const nextLineup = Object.fromEntries(Object.entries(lineup).filter(([slotId]) => validSlotIds.has(slotId)));
    const nextPositions = {};
    const nextRoles = defaultRolesForFormation(nextFormation);
    setSlotRoles(nextRoles);
    setFormation(nextFormation);
    setBaseFormation(nextFormation);
    setLineup(nextLineup);
    setSlotPositions(nextPositions);
    setFormationOpen(false);
    void persistLineup(nextFormation, nextLineup, nextPositions, nextFormation, nextRoles, customLineup);
  }

  function assignPlayer(playerId: string | null) {
    if (!activeSlot) return;
    const nextLineup = { ...lineup };
    if (playerId) nextLineup[activeSlot.id] = playerId;
    else delete nextLineup[activeSlot.id];
    const chosenPosition = activeSlot.positions.length === 1 ? activeSlot.positions[0] : undefined;
    const nextRoles = { ...slotRoles };
    if (chosenPosition) nextRoles[activeSlot.id] = chosenPosition;
    setLineup(nextLineup);
    setSlotRoles(nextRoles);
    setActiveSlot(null);
    if (formation === "Personalizado") {
      const snapshot: LineupSnapshot = { players: nextLineup, positions: slotPositions, roles: nextRoles, baseFormation };
      setCustomLineup(snapshot);
      void persistLineup("Personalizado", nextLineup, slotPositions, baseFormation, nextRoles, snapshot);
    } else void persistLineup(formation, nextLineup, slotPositions, baseFormation, nextRoles, customLineup);
  }

  function handleSlotPointerDown(event: ReactPointerEvent<HTMLElement>, slot: FieldSlot) {
    if (slot.id === "gk" || event.button !== 0 || event.pointerType === "mouse") return;
    dragRef.current = { source: "slot", slotId: slot.id, playerId: lineup[slot.id] ?? "", pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
  }

  function handleSlotMouseDown(event: ReactMouseEvent<HTMLElement>, slot: FieldSlot) {
    if (slot.id === "gk" || event.button !== 0) return;
    dragRef.current = { source: "slot", slotId: slot.id, playerId: lineup[slot.id] ?? "", pointerId: -1, startX: event.clientX, startY: event.clientY, moved: false };
  }

  function handleFieldDragStart(event: ReactDragEvent<HTMLElement>, slot: FieldSlot) {
    if (slot.id === "gk") { event.preventDefault(); return; }
    event.dataTransfer.setData("application/x-lineup-slot", slot.id);
    event.dataTransfer.effectAllowed = "move";
    dragRef.current = null;
    setDraggingSlotId(null);
    setDragPreview(null);
  }

  function moveSlotToCell(slotId: string, target: CellPosition, roleChoice?: string) {
    if (slotId === "gk" || isRestrictedCell(target) || (target.column === GOALKEEPER_CELL.column && target.row === GOALKEEPER_CELL.row)) return;
    const availablePositions = positionsForCell(target);
    if (availablePositions.length === 0) return;
    const draggedSlot = slots.find((slot) => slot.id === slotId);
    if (!draggedSlot) return;
    const previous = slotPositions[slotId] ?? defaultCellPosition(draggedSlot, baseFormation);
    if (previous.column === target.column && previous.row === target.row) return;
    const targetSlots = slots.filter((slot) => slot.id !== slotId && (() => {
      const position = slotPositions[slot.id] ?? defaultCellPosition(slot, baseFormation);
      return position.column === target.column && position.row === target.row;
    })());
    if (targetSlots.length > 1) return;
    const targetSlot = targetSlots[0];
    if (targetSlot && lineup[targetSlot.id]) return;
    if (availablePositions.length > 1 && !roleChoice) {
      setPendingPositionChoice({ slotId, cell: target, choices: availablePositions, action: "move" });
      return;
    }
    const nextRoles = { ...slotRoles };
    delete nextRoles[slotId];
    if (targetSlot) delete nextRoles[targetSlot.id];
    nextRoles[slotId] = roleChoice ?? availablePositions[0];
    const nextPositions: Record<string, CellPosition> = { ...slotPositions, [slotId]: target };
    if (targetSlot) nextPositions[targetSlot.id] = previous;
    setFormation("Personalizado");
    setSlotPositions(nextPositions);
    setSlotRoles(nextRoles);
    const snapshot: LineupSnapshot = { players: lineup, positions: nextPositions, roles: nextRoles, baseFormation };
    setCustomLineup(snapshot);
    void persistLineup("Personalizado", lineup, nextPositions, baseFormation, nextRoles, snapshot);
  }

  function placePlayerAtCell(playerId: string, target: CellPosition, roleChoice?: string) {
    const availablePositions = positionsForCell(target);
    if (availablePositions.length === 0) return;
    if (isRestrictedCell(target)) return;
    const existingSlot = slots.find((slot) => lineup[slot.id] === playerId);
    const occupiedSlot = playerAtCell(target, existingSlot?.id);
    if (occupiedSlot && lineup[occupiedSlot.id] !== playerId) return;
    if (existingSlot) {
      const currentPosition = slotPositions[existingSlot.id] ?? defaultCellPosition(existingSlot, baseFormation);
      if (currentPosition.column === target.column && currentPosition.row === target.row) return;
    }
    if (availablePositions.length > 1 && !roleChoice) {
      setPendingPositionChoice({ playerId, cell: target, choices: availablePositions, action: "place" });
      return;
    }
    const slotAtTarget = slots.find((slot) => {
      const position = slotPositions[slot.id] ?? defaultCellPosition(slot, baseFormation);
      return position.column === target.column && position.row === target.row;
    });
    const distance = (slot: FieldSlot) => {
      const position = slotPositions[slot.id] ?? defaultCellPosition(slot, baseFormation);
      return Math.abs(position.column - target.column) + Math.abs(position.row - target.row);
    };
    const roleSlot = roleSlotForCell(target, existingSlot?.id);
    const availableRoleSlot = roleSlot && (!lineup[roleSlot.id] || roleSlot.id === existingSlot?.id) ? roleSlot : undefined;
    const targetSlot = slotAtTarget ?? availableRoleSlot ?? slots.filter((slot) => !lineup[slot.id] || slot.id === existingSlot?.id).sort((a, b) => distance(a) - distance(b))[0];
    if (!targetSlot) return;
    const nextLineup = { ...lineup };
    const displacedPlayerId = nextLineup[targetSlot.id];
    if (existingSlot && existingSlot.id !== targetSlot.id) {
      if (displacedPlayerId) nextLineup[existingSlot.id] = displacedPlayerId;
      else delete nextLineup[existingSlot.id];
    }
    nextLineup[targetSlot.id] = playerId;
    const nextPositions = { ...slotPositions, [targetSlot.id]: targetSlot.id === "gk" ? GOALKEEPER_CELL : target };
    const nextRoles = { ...slotRoles };
    if (existingSlot && existingSlot.id !== targetSlot.id) delete nextRoles[existingSlot.id];
    delete nextRoles[targetSlot.id];
    nextRoles[targetSlot.id] = roleChoice ?? availablePositions[0];
    setFormation("Personalizado");
    setLineup(nextLineup);
    setSlotPositions(nextPositions);
    setSlotRoles(nextRoles);
    const snapshot: LineupSnapshot = { players: nextLineup, positions: nextPositions, roles: nextRoles, baseFormation };
    setCustomLineup(snapshot);
    void persistLineup("Personalizado", nextLineup, nextPositions, baseFormation, nextRoles, snapshot);
  }

  function choosePendingPosition(positionCode: string) {
    const pending = pendingPositionChoice;
    setPendingPositionChoice(null);
    if (!pending) return;
    if (pending.action === "move" && pending.slotId) moveSlotToCell(pending.slotId, pending.cell, positionCode);
    else if (pending.action === "place" && pending.playerId) placePlayerAtCell(pending.playerId, pending.cell, positionCode);
    else if (pending.action === "select" && pending.slotId) {
      const slot = slots.find((candidate) => candidate.id === pending.slotId);
      if (!slot) return;
      const nextRoles = { ...slotRoles, [slot.id]: positionCode };
      const snapshot: LineupSnapshot = { players: lineup, positions: slotPositions, roles: nextRoles, baseFormation };
      setFormation("Personalizado");
      setSlotRoles(nextRoles);
      setCustomLineup(snapshot);
      void persistLineup("Personalizado", lineup, slotPositions, baseFormation, nextRoles, snapshot);
      setActiveSlot({ ...slot, label: abbreviations[positionCode] ?? positionCode, positions: [positionCode] });
    }
  }

  function handleRosterDragStart(event: ReactDragEvent<HTMLElement>, playerId: string) {
    event.dataTransfer.setData("application/x-lineup-player", playerId);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleRosterPointerDown(event: ReactPointerEvent<HTMLElement>, playerId: string) {
    if (event.pointerType === "mouse" || event.button !== 0) return;
    dragRef.current = { source: "roster", slotId: "", playerId, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
  }

  function handlePitchDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!pitchRef.current) return;
    const rect = pitchRef.current.getBoundingClientRect();
    const target: CellPosition = {
      column: Math.min(7, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * 8))),
      row: Math.min(4, Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * 5))),
    };
    const slotId = event.dataTransfer.getData("application/x-lineup-slot");
    const playerId = event.dataTransfer.getData("application/x-lineup-player");
    if (slotId) moveSlotToCell(slotId, target);
    else if (playerId) placePlayerAtCell(playerId, target);
    else return;
    dragRef.current = null;
    setDraggingSlotId(null);
    setDragPreview(null);
    suppressClickRef.current = true;
    window.setTimeout(() => { suppressClickRef.current = false; }, 300);
  }

  function updateDraggedMarker(clientX: number, clientY: number) {
    const drag = dragRef.current;
    if (!drag || !pitchRef.current) return;
    if (!drag.moved && Math.hypot(clientX - drag.startX, clientY - drag.startY) < 6) return;
    drag.moved = true;
    setDraggingSlotId(drag.source === "slot" ? drag.slotId : null);
    const rect = pitchRef.current.getBoundingClientRect();
    setDragPreview({
      slotId: drag.slotId,
      playerId: drag.playerId,
      left: Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
      top: Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)),
    });
  }

  function handleSlotPointerMove(event: PointerEvent) {
    if (dragRef.current?.pointerId === event.pointerId) updateDraggedMarker(event.clientX, event.clientY);
  }

  function handleSlotMouseMove(event: MouseEvent) {
    if (dragRef.current?.pointerId === -1) updateDraggedMarker(event.clientX, event.clientY);
  }

  function finishDraggedMarker(pointerId: number, clientX: number, clientY: number) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== pointerId) return;
    dragRef.current = null;
    setDraggingSlotId(null);
    setDragPreview(null);
    if (!drag.moved || !pitchRef.current) return;

    const rect = pitchRef.current.getBoundingClientRect();
    const isInsidePitch = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    if (drag.source === "roster" && !isInsidePitch) return;

    suppressClickRef.current = true;
    window.setTimeout(() => { suppressClickRef.current = false; }, 300);
    const target: CellPosition = {
      column: Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8))),
      row: Math.min(4, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 5))),
    };
    if (drag.source === "roster") placePlayerAtCell(drag.playerId, target);
    else moveSlotToCell(drag.slotId, target);
  }

  function handleSlotPointerUp(event: PointerEvent) {
    finishDraggedMarker(event.pointerId, event.clientX, event.clientY);
  }

  function handleSlotMouseUp(event: MouseEvent) {
    finishDraggedMarker(-1, event.clientX, event.clientY);
  }

  function handleSlotPointerCancel(event: PointerEvent) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDraggingSlotId(null);
    setDragPreview(null);
  }

  globalPointerHandlersRef.current = { move: handleSlotPointerMove, up: handleSlotPointerUp, cancel: handleSlotPointerCancel, mouseMove: handleSlotMouseMove, mouseUp: handleSlotMouseUp };

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.replace("/");
  }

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
          <Link className="dashboard-nav-link active" href="/escalacao" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faList} aria-hidden="true" /> Escalação</Link>
          <Link className="dashboard-nav-link" href="/dados-do-time" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faFutbol} aria-hidden="true" /> Dados do Time</Link>
        </nav>
        <p className="dashboard-nav-label dashboard-nav-section-label">ELENCO</p>
        <nav className="dashboard-nav" aria-label="Navegação do elenco">
          <Link className="dashboard-nav-link" href="/jogadores" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faUsers} aria-hidden="true" /> Mercado da Bola</Link>
        </nav>
        <div className="dashboard-sidebar-footer"><span>EST. 2026</span><span>UM TIME. UMA TORCIDA.</span></div>
      </aside>
      {mobileSidebarOpen && <button type="button" className="dashboard-sidebar-backdrop" aria-label="Fechar menu lateral" onClick={() => setMobileSidebarOpen(false)} />}

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <button type="button" className="sidebar-toggle" aria-label={(isMobile ? mobileSidebarOpen : sidebarOpen) ? "Fechar menu lateral" : "Abrir menu lateral"} aria-expanded={isMobile ? mobileSidebarOpen : sidebarOpen} aria-controls="dashboard-sidebar" onClick={() => isMobile ? setMobileSidebarOpen((open) => !open) : setSidebarOpen((open) => !open)}><span/><span/><span/></button>
          <div className="dashboard-account"><span>{session?.user.email}</span><button type="button" className="dashboard-signout" onClick={handleSignOut}>Sair da conta ↗</button></div>
        </header>

        <div className="dashboard-content lineup-content">
          <section className="players-heading lineup-heading">
            <div><p className="dashboard-eyebrow">MEU TIME · ESCALAÇÃO</p><h1>{team?.name ?? "Meu Time"}</h1><p>Escolha a formação e coloque seu elenco em campo.</p></div>
            <div className="players-count"><strong>{loading ? "—" : `${Object.keys(lineup).filter((slotId) => slots.some((slot) => slot.id === slotId) && playerById.has(lineup[slotId])).length}/11`}</strong><span>TITULARES</span></div>
          </section>

          {loading ? <div className="players-empty-state">Carregando time e elenco...</div> : !team ? <section className="lineup-no-team"><p className="dashboard-eyebrow">PRIMEIRO PASSO</p><h2>Cadastre os dados do seu time</h2><p>Depois você poderá escolher uma formação e montar sua escalação.</p><Link className="submit-button" href="/dados-do-time">Dados do Time <span aria-hidden="true">→</span></Link></section> : <div className="lineup-layout">
            <section className="lineup-board-section" aria-label="Campo e escalação">
              <div className="lineup-pitch" ref={pitchRef} aria-label={`Formação ${formation}`} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={handlePitchDrop}>
                {Array.from({ length: 8 }, (_, index) => <span key={`column-${index + 1}`} className="pitch-column-number" style={{ left: `${((index + 0.5) / 8) * 100}%` }} aria-hidden="true">{index + 1}</span>)}
                {['A', 'B', 'C', 'D', 'E'].map((letter, index) => <span key={`row-${letter}`} className="pitch-row-letter" style={{ top: `${((index + 0.5) / 5) * 100}%` }} aria-hidden="true">{letter}</span>)}
                <span className="pitch-center-circle" aria-hidden="true" />
                <span className="pitch-box pitch-box-left" aria-hidden="true" />
                <span className="pitch-box pitch-box-right" aria-hidden="true" />
                <span className="pitch-goal-area pitch-goal-area-left" aria-hidden="true" />
                <span className="pitch-goal-area pitch-goal-area-right" aria-hidden="true" />
                <span className="pitch-penalty-arc pitch-penalty-arc-left" aria-hidden="true" />
                <span className="pitch-penalty-arc pitch-penalty-arc-right" aria-hidden="true" />
                {slots.map((slot) => {
                  const player = lineup[slot.id] ? playerById.get(lineup[slot.id]) : undefined;
                  const position = slotPositions[slot.id] ?? defaultCellPosition(slot, baseFormation);
                  const column = position.column;
                  const row = position.row;
                  const markerX = ((column + 0.5) / 8) * 100;
                  const markerY = ((row + 0.5) / 5) * 100;
                  const isGoalkeeper = slot.id === "gk";
                  const isDragging = draggingSlotId === slot.id && dragPreview?.slotId === slot.id;
                  const roleLabel = displayRole(slot, position);
                  const centerQuadrant = { column: position.column, row: 2 };
                  const centerOptions = positionOptionsForCell(centerQuadrant);
                  const centerPositionOccupied = slots.some((fieldSlot) => {
                    const fieldPosition = slotPositions[fieldSlot.id] ?? defaultCellPosition(fieldSlot, baseFormation);
                    const selectedPosition = slotRoles[fieldSlot.id];
                    const selectedCenterRole = selectedPosition && centerOptions.includes(selectedPosition);
                    return fieldPosition.column === position.column && fieldPosition.row === 2 && (Boolean(lineup[fieldSlot.id]) || Boolean(selectedCenterRole));
                  });
                  const verticalOffset = !isDragging && !centerPositionOccupied
                    ? position.row === 1 ? 40 : position.row === 3 ? -40 : 0
                    : 0;
                  const horizontalOffset = !isDragging && position.column === 6 && position.row === 2
                    ? roleLabel === "CA" ? 30 : roleLabel === "ATA" ? -30 : 0
                    : 0;
                  const left = isDragging ? `${dragPreview.left}%` : horizontalOffset ? `calc(${markerX}% + ${horizontalOffset}px)` : `${markerX}%`;
                  const top = isDragging ? `${dragPreview.top}%` : verticalOffset ? `calc(${markerY}% + ${verticalOffset}px)` : `${markerY}%`;
                  return <button key={slot.id} type="button" draggable={!isGoalkeeper} className={`lineup-slot ${player ? "lineup-slot-filled" : ""} ${isGoalkeeper ? "lineup-slot-fixed" : ""} ${isDragging ? "lineup-slot-dragging" : ""}`} style={{ left, top }} aria-label={player ? `${roleLabel}, ${player.short_name}, overall ${player.overall}.${isGoalkeeper ? " Posição fixa no quadrante 1C." : " Arraste para mudar a posição ou toque para alterar."}` : `${roleLabel}.${isGoalkeeper ? " Posição fixa no quadrante 1C." : " Selecionar jogador."}`} onDragStart={(event) => handleFieldDragStart(event, slot)} onMouseDown={(event) => handleSlotMouseDown(event, slot)} onPointerDown={(event) => handleSlotPointerDown(event, slot)} onClick={() => {
                    if (suppressClickRef.current) { suppressClickRef.current = false; return; }
                    const availablePositions = positionsForCell(position);
                    const selectedPosition = slotRoles[slot.id];
                    if (selectedPosition && availablePositions.includes(selectedPosition)) setActiveSlot({ ...slot, label: abbreviations[selectedPosition] ?? selectedPosition, positions: [selectedPosition] });
                    else if (availablePositions.length > 1) setPendingPositionChoice({ slotId: slot.id, cell: position, choices: availablePositions, action: "select" });
                    else if (availablePositions.length === 1) setActiveSlot({ ...slot, label: abbreviations[availablePositions[0]] ?? availablePositions[0], positions: availablePositions });
                  }}>
                    <span className="lineup-slot-badge">{player ? player.overall : roleLabel}</span>
                    <span className="lineup-slot-name">{player?.short_name ?? "Selecionar"}</span>
                    {player && <span className="lineup-slot-role">{roleLabel}</span>}
                  </button>;
                })}
                {dragPreview && !draggingSlotId && dragRef.current?.source === "roster" && <span className="pitch-drag-ghost" style={{ left: `${dragPreview.left}%`, top: `${dragPreview.top}%` }} aria-hidden="true">{playerById.get(dragPreview.playerId)?.overall}</span>}
              </div>
            </section>

            <aside className="lineup-right-column">
              <section className="lineup-formation-card" aria-label="Configuração da formação">
                <p className="dashboard-eyebrow">FORMAÇÃO TÁTICA</p>
                <div className="lineup-formation-select" ref={formationRef}>
                  <button type="button" className="player-position-control" aria-label="Escolha a formação" aria-haspopup="listbox" aria-controls="lineup-formation-options" aria-expanded={formationOpen} onClick={() => setFormationOpen((open) => !open)}><span>{formation}</span><span className="select-chevron" aria-hidden="true">⌄</span></button>
                  {formationOpen && <div id="lineup-formation-options" className="select-options" role="listbox" aria-label="Formações disponíveis">
                    {formationNames.map((name) => <button type="button" role="option" aria-selected={formation === name} className="select-option" key={name} onClick={() => handleFormation(name)}>{name}</button>)}
                  </div>}
                </div>
                <span className="lineup-save-status" role="status">{saving ? "SALVANDO..." : message === "Escalação salva." ? "FORMAÇÃO SALVA" : message ? "NÃO FOI POSSÍVEL SALVAR" : "ESCOLHA A TÁTICA"}</span>
              </section>

              <section className="lineup-roster-card">
              <div className="lineup-roster-heading"><div><p className="dashboard-eyebrow">ELENCO DISPONÍVEL</p><h2>{players.length} jogador{players.length === 1 ? "" : "es"}</h2></div><FontAwesomeIcon icon={faUsers} aria-hidden="true" /></div>
              {loading ? <div className="players-empty-state">Carregando elenco...</div> : players.length === 0 ? <div className="lineup-empty-roster"><p>Seu time ainda não tem jogadores contratados.</p><Link className="submit-button" href="/jogadores">Ir ao Mercado da Bola <span aria-hidden="true">→</span></Link></div> : <div className="lineup-roster-list">
                {players.map((player) => <div className="lineup-roster-player" key={player.id} draggable onDragStart={(event) => handleRosterDragStart(event, player.id)} onPointerDown={(event) => handleRosterPointerDown(event, player.id)}><span className="player-overall">{player.overall}<small>OVR</small></span><div><strong>{player.short_name}</strong><span>{abbreviations[player.primary_position] ?? player.primary_position}</span></div><small>{assignedPlayerIds.includes(player.id) ? "ESCALADO" : "DISPONÍVEL"}</small></div>)}
              </div>}
              </section>
            </aside>
          </div>}
        </div>
      </section>

      {activeSlot && <div className="player-modal-backdrop lineup-picker-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveSlot(null); }}>
        <section className="lineup-picker-card" role="dialog" aria-modal="true" aria-labelledby="lineup-picker-title">
          <div className="lineup-picker-header"><div><p className="dashboard-eyebrow">ESCOLHER JOGADOR · {activeSlot.label}</p><h2 id="lineup-picker-title">Quem vai para o campo?</h2></div><button type="button" className="player-modal-close" aria-label="Fechar seleção" onClick={() => setActiveSlot(null)}><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
          {lineup[activeSlot.id] && <button type="button" className="lineup-clear-player" onClick={() => assignPlayer(null)}>Remover jogador desta posição</button>}
          {players.length === 0 ? <div className="lineup-empty-roster"><p>Contrate jogadores para o seu time antes de montar a escalação.</p><Link className="submit-button" href="/jogadores" onClick={() => setActiveSlot(null)}>Ir ao Mercado da Bola <span aria-hidden="true">→</span></Link></div> : <div className="lineup-picker-list">
            {players.filter((player) => !assignedPlayerIds.includes(player.id) || player.id === lineup[activeSlot.id]).sort((a, b) => {
              const aMatches = activeSlot.positions.some((position) => a.positions.includes(position) || a.primary_position === position);
              const bMatches = activeSlot.positions.some((position) => b.positions.includes(position) || b.primary_position === position);
              return Number(bMatches) - Number(aMatches) || b.overall - a.overall;
            }).map((player) => {
              const matches = activeSlot.positions.some((position) => player.positions.includes(position) || player.primary_position === position);
              return <button type="button" className="lineup-picker-player" key={player.id} draggable onDragStart={(event) => handleRosterDragStart(event, player.id)} onClick={() => assignPlayer(player.id)}><span className="player-overall">{player.overall}<small>OVR</small></span><strong>{player.short_name}</strong><span className="player-position">{abbreviations[player.primary_position] ?? player.primary_position}</span><small>{matches ? "POSIÇÃO COMPATÍVEL" : "FORA DE POSIÇÃO"}</small></button>;
            })}
          </div>}
        </section>
      </div>}

      {pendingPositionChoice && <div className="player-modal-backdrop lineup-picker-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingPositionChoice(null); }}>
        <section className="lineup-picker-card lineup-role-choice-card" role="dialog" aria-modal="true" aria-labelledby="lineup-role-choice-title">
          <div className="lineup-picker-header"><div><p className="dashboard-eyebrow">ESCOLHA DE POSIÇÃO · {pendingPositionChoice.cell.column + 1}{String.fromCharCode(65 + pendingPositionChoice.cell.row)}</p><h2 id="lineup-role-choice-title">Qual posição o jogador vai ocupar?</h2></div><button type="button" className="player-modal-close" aria-label="Fechar seleção" onClick={() => setPendingPositionChoice(null)}><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
          <div className="lineup-role-choice-list">
            {pendingPositionChoice.choices.map((positionCode) => <button type="button" className="lineup-role-choice" key={positionCode} onClick={() => choosePendingPosition(positionCode)}><strong>{positionNames[positionCode] ?? positionCode}</strong><span>{abbreviations[positionCode] ?? positionCode}</span></button>)}
          </div>
        </section>
      </div>}
    </main>
  );
}
