alter table public.products
  add column if not exists video_url text;

alter table public.products
  add constraint products_video_url_http_check
  check (video_url is null or (length(video_url) <= 2048 and video_url ~* '^https?://'));
