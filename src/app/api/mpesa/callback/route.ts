import { NextRequest, NextResponse } from "next/server";
import { darajaAccessToken, darajaPassword, supabaseAdmin } from "@/lib/mpesa";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const callback = payload?.Body?.stkCallback;
    if (!callback?.CheckoutRequestID) return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback received." });

    const db = supabaseAdmin();
    const { data: booking } = await db.from("bookings")
      .select("id,amount,payment_status")
      .eq("mpesa_checkout_request_id", callback.CheckoutRequestID)
      .maybeSingle();
    if (!booking) return NextResponse.json({ ResultCode: 0, ResultDesc: "No matching booking." });

    if (String(callback.ResultCode) !== "0") {
      await db.from("bookings").update({
        payment_status: "failed",
        mpesa_result_code: String(callback.ResultCode),
        mpesa_result_description: String(callback.ResultDesc || "Payment was not completed."),
      }).eq("id", booking.id);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Failure recorded." });
    }

    const items = callback.CallbackMetadata?.Item || [];
    const read = (name: string) => items.find((item: { Name: string; Value?: unknown }) => item.Name === name)?.Value;
    const callbackAmount = Number(read("Amount"));
    const receipt = String(read("MpesaReceiptNumber") || "");
    const expectedAmount = Math.round(Number(booking.amount));
    if (!receipt || !Number.isFinite(callbackAmount) || callbackAmount !== expectedAmount) {
      await db.from("bookings").update({
        mpesa_result_code: "CALLBACK_MISMATCH",
        mpesa_result_description: "Callback amount or receipt did not match the booking. Manual review required.",
      }).eq("id", booking.id);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback requires review." });
    }

    // Confirm the CheckoutRequestID directly with Daraja before marking the booking paid.
    const { token, host } = await darajaAccessToken();
    const timestamp = new Date().toISOString().replace(/\\D/g, "").slice(0, 14);
    const shortcode = process.env.MPESA_SHORTCODE!;
    const queryResponse = await fetch(`${host}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: darajaPassword(timestamp),
        Timestamp: timestamp,
        CheckoutRequestID: callback.CheckoutRequestID,
      }),
    });
    const verification = await queryResponse.json();
    if (!queryResponse.ok || String(verification.ResultCode) !== "0") {
      await db.from("bookings").update({
        mpesa_result_code: "PENDING_VERIFICATION",
        mpesa_result_description: "Payment callback received; Daraja verification is pending.",
      }).eq("id", booking.id);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Verification pending." });
    }

    await db.from("bookings").update({
      payment_status: "paid",
      mpesa_receipt_number: receipt,
      mpesa_result_code: "0",
      mpesa_result_description: "Payment verified with Daraja.",
      paid_at: new Date().toISOString(),
    }).eq("id", booking.id);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Payment verified." });
  } catch (error) {
    console.error("M-Pesa callback error:", error);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback received for processing." });
  }
}
