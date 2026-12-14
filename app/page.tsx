"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/lib/supabase";

type Team = { name: string; primary_color: string };

export default function Home() {
  const router = useRouter();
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
  const authFormCleared = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [editableAuthFields, setEditableAuthFields] = useState<Record<string, boolean>>({});
  const [authMode, setAuthMode] = useState<"signup" | "login" | "recovery" | "update-password">("login");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  function showMessage(text: string, isError = false) {
    setMessage(text);
    setMessageIsError(isError);
  }

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    void supabase.auth.getSession().then(({ data: { session: current } }) => {
      if (!alive) return;
      setSession(current);
      if (current && !window.location.hash.includes("type=recovery")) router.replace("/dashboard");
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, current) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY") setAuthMode("update-password");
      setSession(current);
      if (current && event !== "PASSWORD_RECOVERY" && !window.location.hash.includes("type=recovery")) router.replace("/dashboard");
      else if (!current) setLoading(false);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [supabase, router]);

  useEffect(() => {
    if (loading || authFormCleared.current) return;
    document.querySelectorAll<HTMLFormElement>(".auth-form").forEach((form) => form.reset());
    setEmail("");
    setPassword("");
    setFullName("");
    setSex("");
    setSexOpen(false);
    setNewPassword("");
    setConfirmNewPassword("");
    setEditableAuthFields({});
    authFormCleared.current = true;
  }, [loading]);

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
    if (authMode === "recovery" && !email.trim()) { showMessage("Informe o e-mail da sua conta.", true); return; }
    if ((authMode === "login" || authMode === "signup") && (!email.trim() || !password)) { showMessage("Preencha o e-mail e a senha.", true); return; }
    if (authMode === "signup" && !fullName.trim()) { showMessage("Informe seu nome.", true); return; }
    if (authMode === "signup" && !sex) { showMessage("Selecione o sexo.", true); return; }
    if (authMode === "update-password" && (!newPassword || !confirmNewPassword)) { showMessage("Preencha e confirme a nova senha.", true); return; }
    setBusy(true); showMessage("");

    if (authMode === "recovery") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setBusy(false);
      showMessage(error ? error.message : "Se houver uma conta para este e-mail, enviaremos um link para redefinir a senha.", Boolean(error));
      return;
    }

    if (authMode === "update-password") {
      if (newPassword !== confirmNewPassword) {
        setBusy(false); showMessage("As senhas não coincidem.", true); return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) { setBusy(false); showMessage(error.message, true); return; }
      await supabase.auth.signOut();
      setSession(null); setTeam(null); setAuthMode("login"); setPassword(""); setNewPassword(""); setConfirmNewPassword(""); setBusy(false);
      showMessage("Senha atualizada. Entre com sua nova senha.");
      return;
    }

    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim(), sex } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      const errorMessage = authMode === "login" && result.error.message === "Invalid login credentials"
        ? "E-mail ou senha inválidos. Confira os dados e tente novamente."
        : result.error.message === "User already registered"
          ? "Este e-mail não pôde ser cadastrado. Se você já tem uma conta, entre nela."
          : result.error.message;
      showMessage(errorMessage, true);
      return;
    }
    if (authMode === "signup" && !result.data.session) {
      showMessage("Se o cadastro puder ser concluído, você receberá um e-mail de confirmação. Se já tem conta, entre.");
    } else if (result.data.session) {
      router.push("/dashboard");
    } else showMessage("Se o cadastro puder ser concluído, você receberá um e-mail de confirmação. Se já tem conta, entre.");
  }

  function unlockAuthField(field: string) {
    setEditableAuthFields((current) => ({ ...current, [field]: true }));
  }

  function togglePasswordVisibility(field: string) {
    setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));
  }

  function passwordVisibilityButton(field: string) {
    const visible = Boolean(visiblePasswords[field]);
    return <button type="button" className="password-toggle" aria-label={visible ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visible} onClick={() => togglePasswordVisibility(field)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {visible && <path d="m4 4 16 16" />}
      </svg>
    </button>;
  }

  async function handleTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); showMessage("");
    const { data, error } = await supabase.from("teams").upsert({ user_id: session.user.id, name: teamName.trim(), primary_color: teamColor }, { onConflict: "user_id" }).select("name, primary_color").single();
    setBusy(false);
    if (error) showMessage(error.message, true);
    else { setTeam(data); showMessage("Time salvo! Você pode editar o nome e a cor quando quiser."); }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setTeam(null); showMessage("Você saiu da sua conta.");
  }

  if (session && authMode !== "update-password") {
    return <main className="dashboard-loading"><p>Abrindo sua área...</p></main>;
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
        <div className="landing-bottom">
          <ol className="steps" aria-label="Como funciona">
            <li><span>01 ·</span> Crie seu time</li>
            <li><span>02 ·</span> Monte o elenco</li>
            <li><span>03 ·</span> Seja o dono</li>
          </ol>
        </div>
      </section>

      <section className="auth-panel" aria-label="Acesso à conta">
      {session && <header className="topbar">
          <button className="login-link text-button" onClick={handleSignOut}>Sair da conta <span aria-hidden="true">↗</span></button>
      </header>}
        <section id="login-form" className="setup-card" aria-labelledby="setup-title">
        <div className="card-heading">
          <div><p className="step-label">{session ? "SEU TIME" : authMode === "recovery" ? "RECUPERAÇÃO DE CONTA" : authMode === "update-password" ? "NOVA SENHA" : "TESSERA DO SÓCIO · Nº 0001"}</p><h2 id="setup-title">{authMode === "recovery" ? "Recupere sua conta" : authMode === "update-password" ? "Defina uma nova senha" : session ? (team ? "Edite a identidade do time" : "Crie a identidade do time") : authMode === "signup" ? "Crie sua conta" : "Entre na sua conta"}</h2></div>
        </div>
        {message && <p className={`status-message ${messageIsError ? "status-message-error" : "status-message-success"}`} role={messageIsError ? "alert" : "status"}>{message}</p>}

        {!supabase ? <div className="team-form"><p className="status-message">Preencha a URL e a chave pública do Supabase no arquivo <code>.env.local</code> e reinicie o servidor.</p></div>
          : loading ? <div className="team-form"><p className="status-message">Carregando...</p></div>
          : authMode === "update-password" && session ? <form className="team-form auth-form" autoComplete="off" onSubmit={handleAuth}>
            <label htmlFor="new-password">Nova senha</label><div className="password-field"><input id="new-password" type={visiblePasswords.newPassword ? "text" : "password"} autoComplete="off" readOnly={!editableAuthFields.newPassword} onFocus={() => unlockAuthField("newPassword")} minLength={6} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="*****" />{passwordVisibilityButton("newPassword")}</div>
            <label htmlFor="confirm-new-password" className="spaced-label">Confirme a nova senha</label><div className="password-field"><input id="confirm-new-password" type={visiblePasswords.confirmNewPassword ? "text" : "password"} autoComplete="off" readOnly={!editableAuthFields.confirmNewPassword} onFocus={() => unlockAuthField("confirmNewPassword")} minLength={6} required value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} placeholder="*****" />{passwordVisibilityButton("confirmNewPassword")}</div>
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Atualizando..." : "Salvar nova senha"}<span aria-hidden="true">→</span></button>
          </form>
          : !session ? <form id="conta" className="team-form auth-form" autoComplete="off" onSubmit={handleAuth}>
            {authMode === "recovery" && <><label htmlFor="recovery-email">E-mail da sua conta</label><input id="recovery-email" type="email" autoComplete="off" readOnly={!editableAuthFields.recoveryEmail} onFocus={() => unlockAuthField("recoveryEmail")} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" /><button type="submit" className="submit-button" disabled={busy}>{busy ? "Enviando..." : "Recuperar Senha"}<span aria-hidden="true">→</span></button><p className="switch-auth"><button type="button" onClick={() => { setAuthMode("login"); showMessage(""); }}>Voltar para entrar</button></p></>}
            {authMode !== "recovery" && <>
            {authMode === "signup" && <><label htmlFor="full-name">Seu nome</label><input id="full-name" type="text" autoComplete="off" readOnly={!editableAuthFields.fullName} onFocus={() => unlockAuthField("fullName")} required maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Como podemos te chamar?" /></>}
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
            <label htmlFor="email" className="spaced-label">E-mail</label><input id="email" type="email" autoComplete="off" readOnly={!editableAuthFields.email} onFocus={() => unlockAuthField("email")} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" />
            <label htmlFor="password" className="spaced-label">Senha</label><div className="password-field"><input id="password" type={visiblePasswords.password ? "text" : "password"} autoComplete="off" readOnly={!editableAuthFields.password} onFocus={() => unlockAuthField("password")} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="*****" />{passwordVisibilityButton("password")}</div>
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Aguarde..." : authMode === "signup" ? "Criar conta" : "Entrar"}<span aria-hidden="true">→</span></button>
            {authMode === "login" && <p className="switch-auth"><button type="button" onClick={() => { setAuthMode("recovery"); showMessage(""); }}>Esqueci minha senha</button></p>}
            <p className="switch-auth">{authMode === "signup" ? "Já tem uma conta?" : "Ainda não tem conta?"} <button type="button" onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); showMessage(""); }}>{authMode === "signup" ? "Entrar" : "Criar conta"}</button></p>
            </>}
          </form>
          : <form className="team-form" onSubmit={handleTeam}>
            <label htmlFor="team-name">Nome do time</label><input id="team-name" name="team-name" placeholder="Ex.: Resenha FC" maxLength={30} minLength={2} required value={teamName} onChange={(event) => setTeamName(event.target.value)} />
            <div className="color-heading"><label htmlFor="team-color">Cor principal</label><span>Escolha a cara do seu time</span></div>
            <div className="color-row"><input id="team-color" name="team-color" type="color" value={teamColor} onChange={(event) => setTeamColor(event.target.value)} aria-label="Escolha a cor principal do time" /><span className="color-value">{teamColor.toUpperCase()}</span></div>
            <button type="submit" className="submit-button" disabled={busy}>{busy ? "Salvando..." : team ? "Salvar alterações" : "Criar meu time"}<span aria-hidden="true">→</span></button>
            <p className="form-note">Leva menos de um minuto. Você pode mudar tudo depois.</p>
          </form>}
        <div className="card-footer"><span>⚽</span> Um time. Uma torcida. A sua história.</div>
        </section>
      </section>
    </main>
  );
}
