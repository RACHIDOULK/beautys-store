ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS courier_lat double precision,
  ADD COLUMN IF NOT EXISTS courier_lng double precision,
  ADD COLUMN IF NOT EXISTS courier_location_updated_at timestamptz;

REVOKE SELECT ON TABLE public.orders FROM PUBLIC, anon, authenticated;

GRANT SELECT (id, user_id, created_at, total_amount, status)
  ON TABLE public.orders TO authenticated;
