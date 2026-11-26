"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import FitnessApp from "./FitnessApp";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AppEntry() {
  const [checking, setChecking] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      const timer = window.setTimeout(() => { setMessage("Sign-in is unavailable. Please try again later."); setChecking(false); }, 0);
      return () => window.clearTimeout(timer);
    }
    let alive = true;
    let version = 0;
    const verify = async () => {
      const current = ++version;
      try {
        const { data, error } = await client.auth.getUser();
        if (alive && current === version) setUserId(!error && !data.user?.is_anonymous ? data.user?.id ?? null : null);
      } catch { if (alive && current === version) setUserId(null); }
      finally { if (alive && current === version) setChecking(false); }
    };
    void verify();
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (!session || event === "SIGNED_OUT") { ++version; setUserId(null); setChecking(false); }
      else { window.setTimeout(() => { if (alive) void verify(); }, 0); }
    });
    return () => { alive = false; ++version; data.subscription.unsubscribe(); };
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const client = getSupabaseBrowserClient();
    if (!client) { setMessage("Sign-in is unavailable."); return; }
    setBusy(true); setMessage("");
    try {
      if (!signup && !email.includes("@")) {
        const { data, error } = await client.functions.invoke("username-login", { body: { username: email.trim().toLowerCase(), password } });
        if (error || !data?.access_token) {
          let reason = data?.error;
          if (error && "context" in error && error.context instanceof Response) {
            const body = await error.context.json().catch(() => null);
            reason = body?.error;
          }
          setMessage(reason || "Unable to sign in. Please try again or use your email."); return;
        }
        const sessionResult = await client.auth.setSession(data);
        if (sessionResult.error) setMessage("Unable to sign in. Please try again.");
        setPassword(""); return;
      }
      const result = signup ? await client.auth.signUp({ email: email.trim(), password, options: { data: { username: username.trim().toLowerCase(), full_name: displayName.trim() } } }) : await client.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) setMessage(signup && result.error.message.includes("Database error") ? "Could not create account. Try another username." : result.error.message);
      else if (!result.data.session) setMessage("Check your email to confirm your account, then sign in.");
      setPassword("");
    } catch { setMessage("Unable to connect. Please try again."); }
    finally { setBusy(false); }
  }
  if (!checking && userId) return <FitnessApp key={userId} userId={userId}/>;
  return <main className="entry-screen"><section className="entry-card">
    <Image src="/assets/best-logo.png" width={84} height={84} alt="BEST" priority/>
    <p className="entry-tagline">Stronger, every day.</p>
    {checking ? <div className="entry-loading" role="status"><span className="loader"/><p>Getting ready…</p></div> :
      <><h1>{signup ? "Create account" : "Welcome back"}</h1><p className="entry-subtitle">{signup ? "Start your training journey." : "Sign in to your training space."}</p>
      <form onSubmit={submit} className="modal-form">
        {signup && <><label className="field-label">Name<input required maxLength={80} value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name"/></label><label className="field-label">Username<input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" title="3–24 letters, numbers or underscores" value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username"/><small>3–24 letters, numbers or underscores. Must be unique.</small></label></>}<label className="field-label">{signup ? "Email" : "Email or username"}<input type={signup ? "email" : "text"} required autoComplete={signup ? "email" : "username"} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/></label>
        <label className="field-label">Password<input type="password" required minLength={6} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label>
        {message && <p className="entry-message" role="status">{message}</p>}
        <button className="primary-submit" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
      </form><button className="entry-switch" disabled={busy} onClick={()=>{setSignup(v=>!v);setMessage("");setPassword("");}}>{signup ? "Already a member? Sign in" : "New here? Create account"}</button></>}
  </section></main>;
}
