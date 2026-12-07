ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS source_reference text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_availability text;

CREATE UNIQUE INDEX IF NOT EXISTS products_source_reference_uidx
  ON public.products (source_reference);
