ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS stock integer,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_stock_nonnegative_check'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_stock_nonnegative_check
      CHECK (stock IS NULL OR stock >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_status_check'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_status_check
      CHECK (status IN ('active', 'low_stock', 'out_of_stock', 'draft'));
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique_idx
  ON public.products (lower(btrim(sku)))
  WHERE sku IS NOT NULL AND btrim(sku) <> '';

CREATE OR REPLACE VIEW public.product_sales_counts AS
SELECT
  item.product_id,
  sum(item.quantity)::bigint AS sales_count
FROM public.order_items AS item
JOIN public.orders AS orders ON orders.id = item.order_id
WHERE lower(orders.status) = 'delivered'
GROUP BY item.product_id;

REVOKE ALL ON public.product_sales_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.product_sales_counts TO service_role;
