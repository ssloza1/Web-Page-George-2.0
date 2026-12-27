create table if not exists public.site_state (
  id text primary key,
  categories jsonb not null default '[]'::jsonb,
  products jsonb not null default '[]'::jsonb,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.site_state enable row level security;

drop policy if exists "Public can read site state" on public.site_state;
create policy "Public can read site state"
  on public.site_state
  for select
  to anon, authenticated
  using (id = 'main');

drop policy if exists "Anonymous CMS can publish site state" on public.site_state;
drop policy if exists "Admins can insert site state" on public.site_state;
drop policy if exists "Admins can update site state" on public.site_state;
drop policy if exists "Admins can delete site state" on public.site_state;

create policy "Admins can insert site state"
  on public.site_state
  for insert
  to authenticated
  with check (
    id = 'main'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admins can update site state"
  on public.site_state
  for update
  to authenticated
  using (
    id = 'main'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    id = 'main'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admins can delete site state"
  on public.site_state
  for delete
  to authenticated
  using (
    id = 'main'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'site_state'
  ) then
    execute 'alter publication supabase_realtime add table public.site_state';
  end if;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read site media" on storage.objects;
drop policy if exists "Admins can upload site media" on storage.objects;
drop policy if exists "Admins can update site media" on storage.objects;
drop policy if exists "Admins can delete site media" on storage.objects;

create policy "Public can read site media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'site-media');

create policy "Admins can upload site media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-media'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admins can update site media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'site-media'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'site-media'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admins can delete site media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-media'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
