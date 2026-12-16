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

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setMessage(error.message);
      setBusy(false);
      return;
    }

    if (data.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      setMessage("Login successful. Redirecting...");
      router.replace(profile?.role === "admin" ? "/admin" : "/");
      router.refresh();
      return;
    }

    setMessage("Login completed, but we could not identify your account. Please try again.");
    setBusy(false);
  }

  return (
    <main className="container section">
      <Link className="brand" href="/">ULTIMATE EXPEDITION</Link>
      <h1>Welcome back</h1>
      <p className="muted">Sign in to manage your bookings and travel stories.</p>
      <form className="form" onSubmit={submit}>
        <input className="field" type="email" required placeholder="Email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        <input className="field" type="password" required placeholder="Password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        <button className="btn btn-dark" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
      <p className="muted">New here? <Link href="/register" style={{ textDecoration: "underline" }}>Create an account</Link></p>
      <p className="muted"><Link href="/" style={{ textDecoration: "underline" }}>Back to homepage</Link></p>
    </main>
  );
}
