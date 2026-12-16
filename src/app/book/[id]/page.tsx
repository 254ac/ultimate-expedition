"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";

type Tour = {
  id: string;
  title: string;
  destination: string;
  description: string | null;
  price: number;
  duration: string | null;
  image_url: string | null;
};

export default function BookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [travelDate, setTravelDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [phone, setPhone] = useState("");
  const [transactionCode, setTransactionCode] = useState("");
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTour() {
      const { data, error } = await supabase
        .from("tour_packages")
        .select("id,title,destination,description,price,duration,image_url")
        .eq("id", params.id)
        .eq("published", true)
        .single();
      if (error || !data) setError("This tour could not be found or is no longer available.");
      else setTour(data as Tour);
      setLoading(false);
    }
    if (params.id) loadTour();
  }, [params.id]);

  const total = tour ? Number(tour.price) * guests : 0;

  async function submitBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!tour || !travelDate || !phone.trim()) {
      setError("Please enter your travel date and contact phone number.");
      return;
    }
    setBusy(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        router.push("/login");
        return;
      }
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          tourist_id: user.id,
          package_id: tour.id,
          travel_date: travelDate,
          guests,
          total_amount: total,
          phone: phone.trim(),
          payment_status: "pending",
        })
        .select("id")
        .single();
      if (bookingError || !booking) throw new Error(bookingError?.message || "Could not create your booking.");
      setCreatedBookingId(booking.id);
      setMessage("Your booking has been saved. Send the payment to the number below, then enter your M-Pesa transaction code.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitTransactionCode() {
    setError("");
    setMessage("");
    if (!createdBookingId || transactionCode.trim().length < 6) {
      setError("Enter a valid M-Pesa transaction code.");
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await supabase
        .from("bookings")
        .update({ payment_reference: transactionCode.trim().toUpperCase() })
        .eq("id", createdBookingId);
      if (updateError) throw updateError;
      setMessage("Payment code submitted. Our team will verify it and update your booking.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit payment code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 42, paddingBottom: 70, maxWidth: 820 }}>
        <div className="eyebrow" style={{ color: "#98702b" }}>Reserve your adventure</div>
        <h1 style={{ marginTop: 8 }}>Book this expedition</h1>
        {loading ? <p className="muted">Loading tour details…</p> : error && !tour ? <div className="card card-body"><p>{error}</p><button className="btn btn-dark" onClick={() => router.push("/")}>Back to tours</button></div> : tour ? (
          <div className="card card-body" style={{ marginTop: 22 }}>
            {tour.image_url && <img src={tour.image_url} alt={tour.title} style={{ width: "100%", maxHeight: 300, objectFit: "contain", background: "#f5f1e8", borderRadius: 12 }} />}
            <div className="eyebrow" style={{ color: "#98702b", marginTop: 16 }}>{tour.destination}</div>
            <h2>{tour.title}</h2>
            {tour.description && <p className="muted">{tour.description}</p>}
            {tour.duration && <p className="muted">Duration: {tour.duration}</p>}
            <p className="price">KES {Number(tour.price).toLocaleString()} per person</p>
            <form onSubmit={submitBooking} style={{ display: "grid", gap: 16, marginTop: 18 }}>
              <label>Travel date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={travelDate} onChange={e => setTravelDate(e.target.value)} /></label>
              <label>Number of guests<input required type="number" min="1" max="30" value={guests} onChange={e => setGuests(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} /></label>
              <label>Your contact phone number<input required type="tel" placeholder="0712345678" value={phone} onChange={e => setPhone(e.target.value)} /></label>
              <div style={{ padding: 16, borderRadius: 12, background: "rgba(152,112,43,.10)" }}>
                <span className="muted">Total amount</span>
                <h2 style={{ margin: "4px 0" }}>KES {total.toLocaleString()}</h2>
              </div>
              {error && <p role="alert" style={{ color: "#b42318" }}>{error}</p>}
              {message && <p role="status" style={{ color: "#24733c" }}>{message}</p>}
              {!createdBookingId && <button className="btn btn-dark" type="submit" disabled={busy}>{busy ? "Saving booking…" : "Create booking"}</button>}
              <p className="muted" style={{ fontSize: 13 }}>After saving your booking, send KES {total.toLocaleString()} to M-Pesa Send Money number +25496710100. Confirm the recipient is Alex Charo.</p>
              {createdBookingId && <div style={{ display: "grid", gap: 12, padding: 16, border: "1px solid #d8c9a7", borderRadius: 12 }}>
                <strong>Submit your M-Pesa transaction code</strong>
                <label>Transaction code<input required value={transactionCode} onChange={e => setTransactionCode(e.target.value.toUpperCase())} placeholder="e.g. QAB12CDEFG" /></label>
                <button className="btn btn-dark" type="button" disabled={busy} onClick={submitTransactionCode}>{busy ? "Submitting…" : "Submit payment code"}</button>
              </div>}
            </form>
          </div>
        ) : null}
      </main>
    </>
  );
}
