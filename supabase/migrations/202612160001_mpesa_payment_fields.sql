-- Ultimate Expedition: M-Pesa booking payment fields
-- Run this in Supabase SQL Editor before testing the payment API.
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS mpesa_checkout_request_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS mpesa_merchant_request_id text,
  ADD COLUMN IF NOT EXISTS mpesa_receipt_number text,
  ADD COLUMN IF NOT EXISTS mpesa_result_code text,
  ADD COLUMN IF NOT EXISTS mpesa_result_description text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Keep payment status values consistent.
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_payment_status_check
  CHECK (payment_status IN ('pending', 'paid', 'failed', 'cancelled'));

CREATE INDEX IF NOT EXISTS bookings_mpesa_checkout_request_id_idx
  ON public.bookings (mpesa_checkout_request_id);
