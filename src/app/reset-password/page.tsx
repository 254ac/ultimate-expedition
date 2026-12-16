"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setMessage("Password could not be changed: " + error.message);
      setBusy(false);
      return;
    }
    setMessage("Your password has been updated. You can now sign in.");
    setBusy(false);
    setTimeout(() => router.replace("/login"), 1200);
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand" href="/">ULTIMATE <span style={{ color: "#c79b43" }}>EXPEDITION</span></Link>
        <div className="eyebrow auth-eyebrow">Account recovery</div>
        <h1>Choose a new password</h1>
        <p className="muted">Enter a new password for your administrator account.</p>
        <form className="form auth-form" onSubmit={updatePassword}>
          <label className="field-label" htmlFor="new-password">New password</label>
          <input id="new-password" className="field" type="password" minLength={8} autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" />
          <label className="field-label" htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" className="field" type="password" minLength={8} autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Enter it again" />
          <button className="btn btn-dark" disabled={busy}>{busy ? "Updating password…" : "Update password"}</button>
        </form>
        {message && <p className="auth-message" role="status" aria-live="polite">{message}</p>}
        <p className="auth-switch"><Link href="/login">Return to sign in</Link></p>
      </section>
    </main>
  );
}
