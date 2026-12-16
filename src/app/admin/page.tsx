"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Tour = {
  id: string;
  title: string;
  destination: string;
  description: string | null;
  price: number;
  duration: string | null;
  image_url: string | null;
  published: boolean;
};

type Booking = { id: string; travel_date: string; guests: number; total_amount: number; payment_status: string; payment_reference: string | null; phone: string | null; created_at: string; };\n\ntype TourForm = {
  title: string;
  destination: string;
  description: string;
  price: string;
  duration: string;
  image_url: string;
  published: boolean;
};

const emptyForm: TourForm = {
  title: "",
  destination: "",
  description: "",
  price: "",
  duration: "",
  image_url: "",
  published: true,
};

export default function Admin() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [tours, setTours] = useState<Tour[]>([]);\n  const [bookings, setBookings] = useState<Booking[]>([]);
  const [form, setForm] = useState<TourForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedImageName, setSelectedImageName] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) {
        setError("Please sign in with your administrator account.");
        setChecking(false);
        return;
      }
      setUserEmail(user.email ?? "");
      const { data: profile, error: roleError } = await supabase
        .from("profiles").select("role").eq("id", user.id).single();
      if (!active) return;
      if (roleError || profile?.role !== "admin") {
        setError(roleError?.message ?? "This account does not have administrator permissions.");
        setChecking(false);
        return;
      }
      setIsAdmin(true);
      const { data, error: loadError } = await supabase
        .from("tour_packages")
        .select("id,title,destination,description,price,duration,image_url,published")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (loadError) setError("Could not load packages: " + loadError.message);
      else setTours((data ?? []) as Tour[]);
      setChecking(false);
    })();
    return () => { active = false; };
  }, []);

  function updateField<K extends keyof TourForm>(key: K, value: TourForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  function startEdit(tour: Tour) {
    setEditingId(tour.id);
    setForm({
      title: tour.title,
      destination: tour.destination,
      description: tour.description ?? "",
      price: String(tour.price),
      duration: tour.duration ?? "",
      image_url: tour.image_url ?? "",
      published: tour.published,
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedImageName("");
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedImageName(file.name);
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    setBusy(true);
    setError("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Your session has expired. Please sign in again.");
      setBusy(false);
      return;
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
    const path = `${user.id}/admin-tours/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from("ultimate-expedition-media").upload(path, file, { upsert: false });
    if (uploadError) {
      setError("Image upload failed: " + uploadError.message);
    } else {
      const { data } = supabase.storage.from("ultimate-expedition-media").getPublicUrl(path);
      updateField("image_url", data.publicUrl);
      setMessage("Image uploaded. Save the package to keep the image attached.");
    }
    setBusy(false);
  }

  async function saveTour(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const price = Number(form.price);
    if (!form.title.trim() || !form.destination.trim() || !form.price || !Number.isFinite(price) || price < 0) {
      setError("Enter a package title, destination and a valid non-negative price.");
      return;
    }
    setBusy(true);
    const payload = {
      title: form.title.trim(),
      destination: form.destination.trim(),
      description: form.description.trim() || null,
      price,
      duration: form.duration.trim() || null,
      image_url: form.image_url.trim() || null,
      published: form.published,
    };
    const result = editingId
      ? await supabase.from("tour_packages").update(payload).eq("id", editingId)
      : await supabase.from("tour_packages").insert(payload);
    if (result.error) {
      setError("Could not save package: " + result.error.message);
    } else {
      setMessage(editingId ? "Tour package updated successfully." : "Tour package added successfully.");
      resetForm();
      const { data, error: refreshError } = await supabase
        .from("tour_packages")
        .select("id,title,destination,description,price,duration,image_url,published")
        .order("created_at", { ascending: false });
      if (refreshError) setError("Saved, but the package list could not refresh: " + refreshError.message);
      else setTours((data ?? []) as Tour[]);
    }
    setBusy(false);
  }

  async function updateBookingStatus(booking: Booking, status: "paid" | "rejected") {\n    const { error: updateError } = await supabase.rpc("admin_update_booking_payment_status", { p_booking_id: booking.id, p_status: status });\n    if (updateError) setError("Could not update booking: " + updateError.message);\n    else { setBookings(current => current.map(item => item.id === booking.id ? { ...item, payment_status: status } : item)); setMessage(`Booking marked ${status}.`); }\n  }\n\n  async function togglePublished(tour: Tour) {
    setError("");
    const { error: updateError } = await supabase
      .from("tour_packages").update({ published: !tour.published }).eq("id", tour.id);
    if (updateError) {
      setError("Could not change package visibility: " + updateError.message);
      return;
    }
    setTours(current => current.map(item => item.id === tour.id ? { ...item, published: !item.published } : item));
  }

  async function deleteTour(tour: Tour) {
    if (!window.confirm(`Delete “${tour.title}”? This cannot be undone.`)) return;
    setError("");
    const { error: deleteError } = await supabase.from("tour_packages").delete().eq("id", tour.id);
    if (deleteError) setError("Could not delete package: " + deleteError.message);
    else {
      setTours(current => current.filter(item => item.id !== tour.id));
      if (editingId === tour.id) resetForm();
      setMessage("Package deleted.");
    }
  }

  if (checking) return <main className="container section"><p className="muted">Checking administrator access…</p></main>;
  if (!isAdmin) return <main className="container section"><Link className="brand" href="/">ULTIMATE EXPEDITION</Link><h1>Admin access required</h1><p className="auth-message">{error}</p><Link className="btn btn-dark" href="/login">Go to sign in</Link></main>;

  return (
    <main className="container section">
      <div className="admin-topbar">
        <div><Link className="brand" href="/">ULTIMATE EXPEDITION</Link><h1 className="admin-heading">Admin dashboard</h1><p className="muted">{userEmail}</p></div>
        <Link className="btn btn-outline" href="/">View website</Link>
      </div>

      <div className="admin-tabs"><a className="admin-tab active" href="#packages">Tour packages</a><a className="admin-tab" href="#package-form">Add a package</a></div>

      {message && <p className="admin-success" role="status">{message}</p>}
      {error && <p className="auth-message" role="alert">{error}</p>}

      <section className="admin-panel" id="bookings">
        <div className="admin-section-title"><div><span className="eyebrow" style={{ color: "#98702b" }}>Customer reservations</span><h2>Bookings &amp; payment verification <span className="admin-count">{bookings.length}</span></h2></div></div>
        {bookings.length === 0 ? <p className="muted">No bookings yet.</p> : <div className="admin-tour-list">{bookings.map(booking => (
          <article className="admin-tour" key={booking.id}>
            <div className="admin-tour-info" style={{ gridColumn: "1 / -1" }}>
              <h3>Booking {booking.id.slice(0, 8).toUpperCase()}</h3>
              <p className="muted">Travel date: {booking.travel_date} · Guests: {booking.guests} · Phone: {booking.phone || "Not supplied"}</p>
              <strong className="price">KES {Number(booking.total_amount).toLocaleString()}</strong>
              <p>M-Pesa code: <strong>{booking.payment_reference || "Not submitted yet"}</strong></p>
              <span className="admin-status draft">{booking.payment_status}</span>
              {booking.payment_reference && booking.payment_status !== "paid" && booking.payment_status !== "rejected" && <div className="admin-tour-actions" style={{ marginTop: 12 }}>
                <button className="btn btn-dark" type="button" onClick={() => updateBookingStatus(booking, "paid")}>Confirm payment</button>
                <button className="btn admin-delete" type="button" onClick={() => updateBookingStatus(booking, "rejected")}>Reject code</button>
              </div>}
            </div>
          </article>
        ))}</div>}
      </section>

      <section className="admin-panel" id="package-form">
        <div className="admin-section-title"><div><span className="eyebrow" style={{ color: "#98702b" }}>Manage your catalogue</span><h2>{editingId ? "Edit tour package" : "Add a tour package"}</h2></div></div>
        <form className="admin-form" onSubmit={saveTour}>
          <label className="admin-label">Package title<input className="field" value={form.title} onChange={e => updateField("title", e.target.value)} placeholder="e.g. Maasai Mara Safari" required /></label>
          <label className="admin-label">Destination<input className="field" value={form.destination} onChange={e => updateField("destination", e.target.value)} placeholder="e.g. Narok, Kenya" required /></label>
          <label className="admin-label">Price (KES)<input className="field" type="number" min="0" step="1" value={form.price} onChange={e => updateField("price", e.target.value)} placeholder="25000" required /></label>
          <label className="admin-label">Duration<input className="field" value={form.duration} onChange={e => updateField("duration", e.target.value)} placeholder="e.g. 3 days / 2 nights" /></label>
          <label className="admin-label admin-wide">Description<textarea className="field" rows={4} value={form.description} onChange={e => updateField("description", e.target.value)} placeholder="Describe the experience, inclusions and highlights…" /></label>
          <div className="admin-label admin-wide">Package photo
            <input className="field" type="file" accept="image/*" onChange={uploadImage} />
            {selectedImageName && <p className="muted" role="status">Selected photo: {selectedImageName}</p>}
            <input className="field" value={form.image_url} onChange={e => updateField("image_url", e.target.value)} placeholder="Or paste an image URL" />
            {form.image_url && <img className="admin-image-preview" src={form.image_url} alt="Tour package preview" />}
          </div>
          <label className="admin-publish"><input type="checkbox" checked={form.published} onChange={e => updateField("published", e.target.checked)} /> Publish this package on the website</label>
          <div className="admin-actions admin-wide"><button className="btn btn-dark" type="submit" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add package"}</button>{editingId && <button className="btn btn-outline" type="button" onClick={resetForm}>Cancel editing</button>}</div>
        </form>
      </section>

      <section className="admin-panel" id="packages">
        <div className="admin-section-title"><div><span className="eyebrow" style={{ color: "#98702b" }}>Your experiences</span><h2>Tour packages <span className="admin-count">{tours.length}</span></h2></div></div>
        {tours.length === 0 ? <p className="muted">No packages yet. Add your first tour above.</p> : <div className="admin-tour-list">{tours.map(tour => (
          <article className="admin-tour" key={tour.id}>
            {tour.image_url ? <img src={tour.image_url} alt="" /> : <div className="admin-tour-placeholder">No photo</div>}
            <div className="admin-tour-info"><h3>{tour.title}</h3><p className="muted">{tour.destination} · {tour.duration || "Duration not set"}</p><strong className="price">KES {Number(tour.price).toLocaleString()}</strong><span className={tour.published ? "admin-status published" : "admin-status draft"}>{tour.published ? "Published" : "Unpublished"}</span></div>
            <div className="admin-tour-actions"><button className="btn btn-outline" type="button" onClick={() => startEdit(tour)}>Edit</button><button className="btn btn-outline" type="button" onClick={() => togglePublished(tour)}>{tour.published ? "Unpublish" : "Publish"}</button><button className="btn admin-delete" type="button" onClick={() => deleteTour(tour)}>Delete</button></div>
          </article>
        ))}</div>}
      </section>
    </main>
  );
}
