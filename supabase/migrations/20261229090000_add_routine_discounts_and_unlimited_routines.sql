alter table public.products
  add column if not exists routines jsonb not null default '[]'::jsonb;

update public.products
set routines = jsonb_build_array(
  jsonb_build_object(
    'title', 'Complétez votre routine',
    'description', '',
    'productIds', routine_steps,
    'discountPercent', 10
  )
)
where routines = '[]'::jsonb
  and jsonb_typeof(routine_steps) = 'array'
  and jsonb_array_length(routine_steps) > 0;
