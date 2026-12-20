alter table public.products
  add column if not exists formats jsonb not null default '[]'::jsonb,
  add column if not exists ingredients text not null default '',
  add column if not exists precautions_usage text not null default '',
  add column if not exists usage_tips text not null default '';
