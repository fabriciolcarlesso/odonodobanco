"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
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
  const [sexOpen, setSexOpen] = useState(false);
  const sexSelectRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signup" | "login" | "recovery" | "update-password">("login");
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, current) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY") setAuthMode("update-password");
      setSession(current);
      setTeam(null);
      if (current) window.setTimeout(() => { if (alive) void loadTeam(current.user.id); }, 0);
      else setLoading(false);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    if (!sexOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!sexSelectRef.current?.contains(event.target as Node)) setSexOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [sexOpen]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (authMode === "signup" && !sex) { setMessage("Selecione o sexo."); return; }
    setBusy(true); setMessage("");

    if (authMode === "recovery") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setBusy(false);
      setMessage(error ? error.message : "Se houver uma conta para este e-mail, enviaremos um link para redefinir a senha.");
      return;
    }

    if (authMode === "update-password") {
      if (newPassword !== confirmNewPassword) {
        setBusy(false); setMessage("As senhas não coincidem."); return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) { setBusy(false); setMessage(error.message); return; }
      await supabase.auth.signOut();
      setSession(null); setTeam(null); setAuthMode("login"); setPassword(""); setNewPassword(""); setConfirmNewPassword(""); setBusy(false);
      setMessage("Senha atualizada. Entre com sua nova senha.");
      return;
    }

    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim(), sex } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      setMessage(result.error.message === "User already registered"
        ? "Este e-mail não pôde ser cadastrado. Se você já tem uma conta, entre nela."
        : result.error.message);
      return;
    }
    if (authMode === "signup" && !result.data.session) {
      setMessage("Se o cadastro puder ser concluído, você receberá um e-mail de confirmação. Se já tem conta, entre.");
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
      <section className="visual-panel" aria-labelledby="hero-title">
        <p className="established">EST. 2026</p>
        <div className="visual-copy">
          <h1 id="hero-title">O DONO<br />DO BANCO</h1>
          <span className="italy-stripe" aria-hidden="true" />
          <p className="manifesto">O banco é seu, o time também. Futebol é de quem joga.</p>
        </div>
        <ol className="steps" aria-label="Como funciona">
          <li><span>01 ·</span> Crie seu time</li>
          <li><span>02 ·</span> Monte o elenco</li>
          <li><span>03 ·</span> Seja o dono</li>
        </ol>
      </section>

      <section className="auth-panel" aria-label="Acesso à conta">
        {session && <header className="topbar">
          <button className="login-link text-button" onClick={handleSignOut}>Sair da conta <span aria-hidden="true">↗</span></button>
        </header>}
        <section className="setup-card" aria-labelledby="setup-title">
        <div className="card-heading">
          <div><p className="step-label">{session ? "SEU TIME" : authMode === "recovery" ? "RECUPERAÇÃO DE CONTA" : authMode === "update-password" ? "NOVA SENHA" : "TESSERA DO SÓCIO · Nº 0001"}</p><h2 id="setup-title">{authMode === "recovery" ? "Recupere sua conta" : authMode === "update-password" ? "Defina uma nova senha" : session ? (team ? "Edite a identidade do time" : "Crie a identidade do time") : authMode === "signup" ? "Crie sua conta" : "Entre na sua conta"}</h2></div>
        </div>

        {!supabase ? <div className="team-form"><p className="status-message">Preencha a URL e a chave pública do Supabase no arquivo <code>.env.local</code> e reinicie o servidor.</p></div>
          : loading ? <div className="team-form"><p className="status-message">Carregando...</p></div>
          : authMode === "update-password" && session ? <form className="team-form" onSubmit={handleAuth}>
            <label htmlFor="new-password">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Pelo menos 6 caracteres" />
            <label htmlFor="confirm-new-password" className="spaced-label">Confirme a nova senha</label><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={6} required value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} placeholder="Digite a senha novamente" />
            {message && <p className="status-message" role="status">{message}</p>}
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Atualizando..." : "Salvar nova senha"}<span aria-hidden="true">→</span></button>
          </form>
          : !session ? <form id="conta" className="team-form" onSubmit={handleAuth}>
            {authMode === "recovery" && <><label htmlFor="recovery-email">E-mail da sua conta</label><input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" />{message && <p className="status-message" role="status">{message}</p>}<button type="submit" className="submit-button" disabled={busy}>{busy ? "Enviando..." : "Enviar link de recuperação"}<span aria-hidden="true">→</span></button><p className="switch-auth"><button type="button" onClick={() => { setAuthMode("login"); setMessage(""); }}>Voltar para entrar</button></p></>}
            {authMode !== "recovery" && <>
            {authMode === "signup" && <><label htmlFor="full-name">Seu nome</label><input id="full-name" type="text" autoComplete="name" required maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Como podemos te chamar?" /></>}
            {authMode === "signup" && <>
              <label id="sex-label" htmlFor="sex" className="spaced-label">Sexo</label>
              <div className="select-wrapper" ref={sexSelectRef}>
                <button id="sex" type="button" className="select-control" role="combobox" aria-labelledby="sex-label" aria-haspopup="listbox" aria-controls="sex-options" aria-expanded={sexOpen} onClick={() => setSexOpen((open) => !open)}>
                  <span className={sex ? "" : "select-placeholder"}>{sex ? sex[0].toUpperCase() + sex.slice(1) : "Selecione"}</span><span className="select-chevron" aria-hidden="true">⌄</span>
                </button>
                {sexOpen && <div id="sex-options" className="select-options" role="listbox" aria-labelledby="sex-label">
                  {["masculino", "feminino"].map((option) => <button key={option} type="button" role="option" aria-selected={sex === option} className="select-option" onClick={() => { setSex(option); setSexOpen(false); }}>{option[0].toUpperCase() + option.slice(1)}</button>)}
                </div>}
              </div>
            </>}
            <label htmlFor="email" className="spaced-label">E-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" />
            <label htmlFor="password" className="spaced-label">Senha</label><input id="password" type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Pelo menos 6 caracteres" />
            {message && <p className="status-message" role="status">{message}</p>}
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Aguarde..." : authMode === "signup" ? "Criar conta" : "Entrar"}<span aria-hidden="true">→</span></button>
            {authMode === "login" && <p className="switch-auth"><button type="button" onClick={() => { setAuthMode("recovery"); setMessage(""); }}>Esqueci minha senha</button></p>}
            <p className="switch-auth">{authMode === "signup" ? "Já tem uma conta?" : "Ainda não tem conta?"} <button type="button" onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setMessage(""); }}>{authMode === "signup" ? "Entrar" : "Criar conta"}</button></p>
            </>}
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
      </section>
    </main>
  );
}
