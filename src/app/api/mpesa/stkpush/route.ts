import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { darajaAccessToken, darajaPassword, normalizeKenyanPhone, supabaseAdmin } from "@/lib/mpesa";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!jwt) return NextResponse.json({ error: "Please sign in before paying." }, { status: 401 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(jwt);
    if (authError || !user) return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });

    const body = await request.json();
    const bookingId = String(body.bookingId || "");
    if (!bookingId) return NextResponse.json({ error: "A booking ID is required." }, { status: 400 });

    const db = supabaseAdmin();
    const { data: booking, error: bookingError } = await db
      .from("bookings")
      .select("id,tourist_id,total_amount,payment_status")
      .eq("id", bookingId)
      .eq("tourist_id", user.id)
      .single();
    if (bookingError || !booking) return NextResponse.json({ error: "Booking not found for this account." }, { status: 404 });
    if (booking.payment_status === "paid") return NextResponse.json({ error: "This booking is already paid." }, { status: 409 });

    const amount = Math.round(Number(booking.total_amount));
    if (!Number.isSafeInteger(amount) || amount < 1) return NextResponse.json({ error: "The booking amount is invalid." }, { status: 400 });
    let phone: string;
    try {
      phone = normalizeKenyanPhone(String(body.phone || ""));
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Invalid phone number." }, { status: 400 });
    }
    const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const shortcode = process.env.MPESA_SHORTCODE!;
    const callbackUrl = process.env.MPESA_CALLBACK_URL!;
    if (!shortcode || !process.env.MPESA_PASSKEY || !callbackUrl) {
      return NextResponse.json({ error: "M-Pesa sandbox configuration is incomplete." }, { status: 503 });
    }

    const { token, host } = await darajaAccessToken();
    const response = await fetch(`${host}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: darajaPassword(timestamp),
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: `UE-${String(booking.id).slice(0, 10)}`,
        TransactionDesc: "Ultimate Expedition tour booking",
      }),
    });
    const result = await response.json();
    if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
      return NextResponse.json({ error: result.errorMessage || result.ResponseDescription || "Safaricom did not accept the payment request." }, { status: 502 });
    }

    const { error: saveError } = await db.from("bookings").update({
      phone,
      payment_status: "pending",
      mpesa_checkout_request_id: result.CheckoutRequestID,
      mpesa_merchant_request_id: result.MerchantRequestID || null,
      mpesa_result_code: null,
      mpesa_result_description: "STK Push sent; awaiting customer confirmation.",
    }).eq("id", booking.id).eq("tourist_id", user.id);
    if (saveError) throw saveError;

    return NextResponse.json({ success: true, message: "M-Pesa prompt sent. Enter your PIN on your phone to complete payment." });
  } catch (error) {
    console.error("M-Pesa STK push error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Payment request failed." }, { status: 500 });
  }
}
