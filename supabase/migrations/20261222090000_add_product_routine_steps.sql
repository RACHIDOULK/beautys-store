alter table public.products
  add column if not exists routine_steps jsonb not null default '[]'::jsonb;
