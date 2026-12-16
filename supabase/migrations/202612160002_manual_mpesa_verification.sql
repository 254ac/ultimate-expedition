-- Allow tourists to submit only the payment reference for their own booking.
GRANT UPDATE (payment_reference) ON public.bookings TO authenticated;

DROP POLICY IF EXISTS "Tourists submit own payment reference" ON public.bookings;
CREATE POLICY "Tourists submit own payment reference"
ON public.bookings
FOR UPDATE
TO authenticated
USING (tourist_id = auth.uid())
WITH CHECK (tourist_id = auth.uid());

-- Admin-only payment status changes. SECURITY DEFINER keeps tourists from
-- changing payment_status through the public client.
CREATE OR REPLACE FUNCTION public.admin_update_booking_payment_status(
  p_booking_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_status NOT IN ('paid', 'rejected') THEN
    RAISE EXCEPTION 'Invalid payment status';
  END IF;

  UPDATE public.bookings
  SET payment_status = p_status
  WHERE id = p_booking_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_booking_payment_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_booking_payment_status(uuid, text) TO authenticated;
