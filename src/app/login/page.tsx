"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      setMessage(error?.message || "Unable to sign in. Please try again.");
      setBusy(false);
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (adminMode && profile?.role !== "admin") {
      await supabase.auth.signOut();
      setMessage("This account does not have administrator access.");
      setBusy(false);
      return;
    }
    router.replace(profile?.role === "admin" ? "/admin" : "/");
    router.refresh();
  }

  async function sendPasswordReset() {
    if (!email.trim()) {
      setMessage("Enter your administrator email address first.");
      return;
    }
    setResetBusy(true);
    setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setMessage(error ? error.message : "If this email belongs to an account, a password reset link has been sent. Check your inbox and spam folder.");
    setResetBusy(false);
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/">ULTIMATE <span style={{ color: "#c79b43" }}>EXPEDITION</span></Link>
        <div className="eyebrow auth-eyebrow">Discover. Explore. Experience.</div>
        <h1>{adminMode ? "Administrator sign in" : "Welcome back"}</h1>
        <p className="muted">{adminMode ? "Secure access for the site administrator." : "Sign in to continue to your private expedition space."}</p>
        <form className="form auth-form" onSubmit={submit}>
          <label className="field-label" htmlFor="login-email">Email address</label>
          <input id="login-email" className="field" type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <label className="field-label" htmlFor="login-password">Password</label>
          <input id="login-password" className="field" type="password" required placeholder="Your password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
          <button className="btn btn-dark" disabled={busy}>{busy ? "Signing in..." : adminMode ? "Sign in as administrator" : "Sign in"}</button>
        </form>
        {adminMode && <button className="text-action" type="button" disabled={resetBusy} onClick={sendPasswordReset}>{resetBusy ? "Sending reset link..." : "Forgot administrator password?"}</button>}
        {message && <p className="auth-message" role="status" aria-live="polite">{message}</p>}
        {!adminMode ? <p className="auth-switch">New to Ultimate Expedition? <Link href="/register">Create an account</Link></p> : null}
        <button className="text-action" type="button" onClick={() => { setAdminMode(!adminMode); setMessage(""); }}>{adminMode ? "Traveller sign in" : "Administrator sign in"}</button>
      </section>
    </main>
  );
}
