"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFutbol, faGaugeHigh, faList, faUsers } from "@fortawesome/free-solid-svg-icons";
import { createSupabaseClient } from "@/lib/supabase";

type Team = { name: string; primary_color: string };

export default function Dashboard() {
  const router = useRouter();
  const [supabase] = useState(() => {
    try { return createSupabaseClient(); } catch { return null; }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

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
    async function loadUser(session: Session | null) {
      if (!alive) return;
      if (!session) {
        setSession(null);
        router.replace("/");
        return;
      }
      setSession(session);
      const { data, error } = await client.from("teams").select("name, primary_color").eq("user_id", session.user.id).maybeSingle();
      if (!alive) return;
      if (error) setMessage("Não consegui carregar os dados do seu time.");
      else if (data) setTeam(data);
      setLoading(false);
    }
    void client.auth.getSession().then(({ data }) => { void loadUser(data.session); });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => {
      if (!current) { void loadUser(null); return; }
      setSession(current);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase, router]);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (!supabase) return <main className="dashboard-loading"><p>Configure a URL e a chave pública do Supabase no arquivo .env.local.</p></main>;

  return (
    <main className={`dashboard-shell ${sidebarOpen ? "" : "sidebar-closed"} ${mobileSidebarOpen ? "mobile-sidebar-open" : ""}`}>
      <aside className="dashboard-sidebar" id="dashboard-sidebar">
        <a className="dashboard-brand" href="/dashboard" onClick={() => setMobileSidebarOpen(false)}>O DONO<br />DO BANCO</a>
        <p className="dashboard-nav-label">CLUBE</p>
        <nav className="dashboard-nav" aria-label="Navegação do clube">
          <Link className="dashboard-nav-link active" href="/dashboard" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faGaugeHigh} aria-hidden="true" /> Visão geral</Link>
        </nav>
        <p className="dashboard-nav-label dashboard-nav-section-label">MEU TIME</p>
        <nav className="dashboard-nav" aria-label="Meu time">
          <Link className="dashboard-nav-link" href="/escalacao" onClick={() => setMobileSidebarOpen(false)}><FontAwesomeIcon icon={faList} aria-hidden="true" /> Escalação</Link>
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
        <div className="dashboard-content" id="overview">
          <section className="dashboard-welcome">
            <div><p className="dashboard-eyebrow">SEU CLUBE, SUAS REGRAS</p><h2>Bem-vindo ao seu banco.</h2><p>Monte a identidade do seu time e prepare a torcida.</p></div>
            <span className="dashboard-ball" aria-hidden="true">⚽</span>
          </section>

          <section className="dashboard-team-section">
            <div className="dashboard-section-heading"><div><p className="dashboard-eyebrow">SEU CLUBE</p><h2>Seu time</h2></div></div>
            <div className="dashboard-card dashboard-summary-card">
              {loading ? <p className="dashboard-loading-copy">Carregando seu time...</p> : <>
                {message && <p className="status-message status-message-error" role="alert">{message}</p>}
                {team ? <div className="team-summary"><span className="team-color-swatch" style={{ backgroundColor: team.primary_color }} aria-hidden="true"/><div><p className="dashboard-eyebrow">TIME CADASTRADO</p><h3>{team.name}</h3><span className="color-value">COR PRINCIPAL · {team.primary_color.toUpperCase()}</span></div></div> : <div className="team-empty"><p>Seu time ainda não tem uma identidade cadastrada.</p><Link className="submit-button" href="/dados-do-time">Criar meu time <span aria-hidden="true">→</span></Link></div>}
                {team && <Link className="dashboard-edit-link" href="/dados-do-time">Editar meu time ↗</Link>}
              </>}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
