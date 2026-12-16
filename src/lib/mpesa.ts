import { createClient } from "@supabase/supabase-js";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};

export const supabaseAdmin = () =>
  createClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });

export async function darajaAccessToken() {
  const key = required("MPESA_CONSUMER_KEY");
  const secret = required("MPESA_CONSUMER_SECRET");
  const host = process.env.MPESA_ENVIRONMENT === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
  const credentials = Buffer.from(`${key}:${secret}`).toString("base64");
  const response = await fetch(`${host}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.errorMessage || "Could not authenticate with Daraja.");
  }
  return { token: data.access_token as string, host };
}

export function darajaPassword(timestamp: string) {
  const shortcode = required("MPESA_SHORTCODE");
  const passkey = required("MPESA_PASSKEY");
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

export function normalizeKenyanPhone(value: string) {
  const digits = value.replace(/\\D/g, "");
  if (/^07\\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^01\\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\\d{8}$/.test(digits)) return digits;
  throw new Error("Enter a valid Kenyan M-Pesa phone number, e.g. 0712345678.");
}
