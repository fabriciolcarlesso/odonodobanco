"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/lib/supabase";

type Team = { name: string; primary_color: string };

export default function Home() {
  const [supabase] = useState(() => {
    try { return createSupabaseClient(); } catch { return null; }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamColor, setTeamColor] = useState("#d9fb57");
  const [fullName, setFullName] = useState("");
  const [sex, setSex] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signup" | "login">("signup");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    const loadTeam = async (userId: string) => {
      const { data, error } = await supabase.from("teams").select("name, primary_color").eq("user_id", userId).maybeSingle();
      if (!alive) return;
      if (error) setMessage("Não consegui carregar seu time. Confira se o SQL do Supabase foi executado.");
      else if (data) { setTeam(data); setTeamName(data.name); setTeamColor(data.primary_color); }
      setLoading(false);
    };
    void supabase.auth.getSession().then(({ data: { session: current } }) => {
      if (!alive) return;
      setSession(current);
      if (current) void loadTeam(current.user.id); else setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, current) => {
      if (!alive) return;
      setSession(current);
      setTeam(null);
      if (current) window.setTimeout(() => { if (alive) void loadTeam(current.user.id); }, 0);
      else setLoading(false);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim(), sex } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) { setMessage(result.error.message); return; }
    if (authMode === "signup" && !result.data.session) {
      setMessage("Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre.");
    } else setMessage(authMode === "signup" ? "Conta criada. Agora escolha o nome e as cores do time." : "Você entrou. Vamos ao seu time!");
  }

  async function handleTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("teams").upsert({ user_id: session.user.id, name: teamName.trim(), primary_color: teamColor }, { onConflict: "user_id" }).select("name, primary_color").single();
    setBusy(false);
    if (error) setMessage(error.message);
    else { setTeam(data); setMessage("Time salvo! Você pode editar o nome e a cor quando quiser."); }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setTeam(null); setMessage("Você saiu da sua conta.");
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="O Dono do Banco, início"><span className="brand-mark">B</span><span>O DONO DO BANCO</span></a>
        {session ? <button className="login-link text-button" onClick={handleSignOut}>Sair da conta <span aria-hidden="true">↗</span></button> : <a className="login-link" href="#conta">Já tenho conta <span aria-hidden="true">↗</span></a>}
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow"><span /> SEU TIME COMEÇA AQUI</p>
        <h1 id="hero-title">O banco é seu.<br /><span>O time também.</span></h1>
        <p className="intro">Crie sua conta, dê um nome ao seu time e escolha as cores que vão entrar em campo.</p>
      </section>

      <section className="setup-card" aria-labelledby="setup-title">
        <div className="card-heading">
          <div><p className="step-label">{session ? "SEU TIME" : "PRIMEIRO PASSO"} <span>01 / 01</span></p><h2 id="setup-title">{session ? (team ? "Edite a identidade do time" : "Crie a identidade do time") : (authMode === "signup" ? "Crie sua conta" : "Entre na sua conta")}</h2></div>
          <div className="shirt" style={{ backgroundColor: teamColor }} aria-hidden="true"><span /></div>
        </div>

        {!supabase ? <div className="team-form"><p className="status-message">Preencha a URL e a chave pública do Supabase no arquivo <code>.env.local</code> e reinicie o servidor.</p></div>
          : loading ? <div className="team-form"><p className="status-message">Carregando...</p></div>
          : !session ? <form id="conta" className="team-form" onSubmit={handleAuth}>
            {authMode === "signup" && <><label htmlFor="full-name">Seu nome</label><input id="full-name" type="text" autoComplete="name" required maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Como podemos te chamar?" /></>}
            {authMode === "signup" && <><label htmlFor="sex" className="spaced-label">Sexo</label><select id="sex" required value={sex} onChange={(event) => setSex(event.target.value)}><option value="" disabled>Selecione</option><option value="masculino">Masculino</option><option value="feminino">Feminino</option></select></>}
            <label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" />
            <label htmlFor="password" className="spaced-label">Senha</label><input id="password" type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Pelo menos 6 caracteres" />
            {message && <p className="status-message" role="status">{message}</p>}
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Aguarde..." : authMode === "signup" ? "Criar conta" : "Entrar"}<span aria-hidden="true">→</span></button>
            <p className="switch-auth">{authMode === "signup" ? "Já tem uma conta?" : "Ainda não tem conta?"} <button type="button" onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setMessage(""); }}>{authMode === "signup" ? "Entrar" : "Criar conta"}</button></p>
          </form>
          : <form className="team-form" onSubmit={handleTeam}>
            <label htmlFor="team-name">Nome do time</label><input id="team-name" name="team-name" placeholder="Ex.: Resenha FC" maxLength={30} minLength={2} required value={teamName} onChange={(event) => setTeamName(event.target.value)} />
            <div className="color-heading"><label htmlFor="team-color">Cor principal</label><span>Escolha a cara do seu time</span></div>
            <div className="color-row"><input id="team-color" name="team-color" type="color" value={teamColor} onChange={(event) => setTeamColor(event.target.value)} aria-label="Escolha a cor principal do time" /><span className="color-value">{teamColor.toUpperCase()}</span></div>
            {message && <p className="status-message" role="status">{message}</p>}
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Salvando..." : team ? "Salvar alterações" : "Criar meu time"}<span aria-hidden="true">→</span></button>
            <p className="form-note">Leva menos de um minuto. Você pode mudar tudo depois.</p>
          </form>}
        <div className="card-footer"><span>⚽</span> Um time. Uma torcida. A sua história.</div>
      </section>
      <footer className="site-footer"><span>O DONO DO BANCO</span><span>FUTEBOL É DE QUEM JOGA.</span></footer>
    </main>
  );
}
