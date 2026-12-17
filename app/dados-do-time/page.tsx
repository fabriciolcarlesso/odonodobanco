"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFutbol, faGaugeHigh, faList, faUsers } from "@fortawesome/free-solid-svg-icons";
import { createSupabaseClient } from "@/lib/supabase";

type Team = { name: string; primary_color: string };

export default function MyTeam() {
  const router = useRouter();
  const [supabase] = useState(() => {
    try { return createSupabaseClient(); } catch { return null; }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [team, setTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamColor, setTeamColor] = useState("#d9fb57");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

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
    async function loadUser(current: Session | null) {
      if (!alive) return;
      if (!current) { router.replace("/"); return; }
      setSession(current);
      const { data, error } = await client.from("teams").select("name, primary_color").eq("user_id", current.user.id).maybeSingle();
      if (!alive) return;
      if (error) {
        setMessage("Não consegui carregar seu time. Confira se o SQL do Supabase foi executado.");
        setMessageIsError(true);
      } else if (data) {
        setTeam(data);
        setTeamName(data.name);
        setTeamColor(data.primary_color);
      }
      setLoading(false);
    }
    void client.auth.getSession().then(({ data }) => { void loadUser(data.session); });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => {
      if (!current) void loadUser(null);
      else setSession(current);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase, router]);

  async function handleTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("teams").upsert({ user_id: session.user.id, name: teamName.trim(), primary_color: teamColor }, { onConflict: "user_id" }).select("name, primary_color").single();
    setBusy(false);
    if (error) { setMessage(error.message); setMessageIsError(true); }
    else { setTeam(data); setMessage("Time salvo! Você pode editar o nome e a cor quando quiser."); setMessageIsError(false); }
  }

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
          <Link className="dashboard-nav-link" href="/escalacao" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faList} aria-hidden="true" /> Escalação</Link>
          <Link className="dashboard-nav-link active" href="/dados-do-time" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faFutbol} aria-hidden="true" /> Dados do Time</Link>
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
        <div className="dashboard-content">
          <section className="dashboard-team-section">
            <div className="dashboard-section-heading"><div><p className="dashboard-eyebrow">PRIMEIRO PASSO</p><h2>{team ? "A identidade do seu time" : "Crie a identidade do seu time"}</h2></div><span>01 / 03</span></div>
            <div className="dashboard-card">
              {loading ? <p className="dashboard-loading-copy">Carregando seu time...</p> : <>
                {message && <p className={`status-message ${messageIsError ? "status-message-error" : "status-message-success"}`} role={messageIsError ? "alert" : "status"}>{message}</p>}
                <form className="team-form" onSubmit={handleTeam}>
                  <label htmlFor="team-name">Nome do time</label><input id="team-name" name="team-name" placeholder="Ex.: Resenha FC" maxLength={30} minLength={2} required value={teamName} onChange={(event) => setTeamName(event.target.value)} />
                  <div className="color-heading"><label htmlFor="team-color">Cor principal</label><span>Escolha a cara do seu time</span></div>
                  <div className="color-row"><input id="team-color" name="team-color" type="color" value={teamColor} onChange={(event) => setTeamColor(event.target.value)} aria-label="Escolha a cor principal do time" /><span className="color-value">{teamColor.toUpperCase()}</span></div>
                  <button type="submit" className="submit-button" disabled={busy}>{busy ? "Salvando..." : team ? "Salvar alterações" : "Criar meu time"}<span aria-hidden="true">→</span></button>
                  <p className="form-note">Leva menos de um minuto. Você pode mudar tudo depois.</p>
                </form>
                <div className="card-footer"><span>⚽</span> Um time. Uma torcida. A sua história.</div>
              </>}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
