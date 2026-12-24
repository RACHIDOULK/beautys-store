alter table public.products
  add column if not exists short_description text not null default '';
