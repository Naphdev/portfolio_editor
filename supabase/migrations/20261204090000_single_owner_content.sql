-- Single-owner content management: draft is private, published content is public.
create table if not exists public.site_admins (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.site_admins enable row level security;

create or replace function public.is_site_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.site_admins where owner_id = (select auth.uid())
  );
$$;

revoke all on function public.is_site_owner() from public, anon;
grant execute on function public.is_site_owner() to authenticated;

create table if not exists public.site_content_drafts (
  id smallint primary key check (id = 1),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_content_published (
  id smallint primary key check (id = 1),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  revision bigint not null default 1,
  published_by uuid not null references auth.users(id),
  published_at timestamptz not null default now()
);

create table if not exists public.site_content_history (
  revision bigint generated always as identity primary key,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  published_by uuid not null references auth.users(id),
  published_at timestamptz not null default now()
);

alter table public.site_content_drafts enable row level security;
alter table public.site_content_published enable row level security;
alter table public.site_content_history enable row level security;

create policy "owners manage content drafts"
  on public.site_content_drafts for all to authenticated
  using ((select public.is_site_owner()))
  with check ((select public.is_site_owner()));

create policy "anyone reads published content"
  on public.site_content_published for select to anon, authenticated
  using (true);

create policy "owners manage published content"
  on public.site_content_published for all to authenticated
  using ((select public.is_site_owner()))
  with check ((select public.is_site_owner()));

create policy "owners read content history"
  on public.site_content_history for select to authenticated
  using ((select public.is_site_owner()));

create or replace function public.filter_published_site_content(payload jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select payload || jsonb_build_object(
    'packages', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'packages', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'addOns', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'addOns', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'otherServices', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'otherServices', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'portfolio', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'portfolio', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'faqs', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'faqs', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'promotions', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'promotions', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb),
    'reviews', coalesce((
      select jsonb_agg(item order by coalesce((item->>'sortOrder')::integer, 0))
      from jsonb_array_elements(coalesce(payload->'reviews', '[]'::jsonb)) as entries(item)
      where coalesce((item->>'isPublished')::boolean, false)
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.filter_published_site_content(jsonb) from public, anon, authenticated;

create or replace function public.publish_site_content()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  draft_content jsonb;
  current_revision bigint;
  next_revision bigint;
begin
  if not (select public.is_site_owner()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select content into draft_content
  from public.site_content_drafts
  where id = 1
  for update;

  if draft_content is null then
    raise exception 'draft content is missing' using errcode = 'P0002';
  end if;

  draft_content := public.filter_published_site_content(draft_content);

  select revision into current_revision
  from public.site_content_published
  where id = 1
  for update;

  if current_revision is not null then
    insert into public.site_content_history (content, published_by, published_at)
    select content, published_by, published_at
    from public.site_content_published where id = 1;
  end if;

  next_revision := coalesce(current_revision, 0) + 1;

  insert into public.site_content_published (id, content, revision, published_by, published_at)
  values (1, draft_content, next_revision, (select auth.uid()), now())
  on conflict (id) do update set
    content = excluded.content,
    revision = excluded.revision,
    published_by = excluded.published_by,
    published_at = excluded.published_at;

  return next_revision;
end;
$$;

create or replace function public.restore_site_content(target_revision bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  restored_content jsonb;
  current_revision bigint;
  next_revision bigint;
begin
  if not (select public.is_site_owner()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select content into restored_content
  from public.site_content_history
  where revision = target_revision;

  if restored_content is null then
    raise exception 'requested revision is missing' using errcode = 'P0002';
  end if;

  select revision into current_revision
  from public.site_content_published
  where id = 1
  for update;

  if current_revision is not null then
    insert into public.site_content_history (content, published_by, published_at)
    select content, published_by, published_at
    from public.site_content_published where id = 1;
  end if;

  next_revision := coalesce(current_revision, 0) + 1;

  insert into public.site_content_published (id, content, revision, published_by, published_at)
  values (1, restored_content, next_revision, (select auth.uid()), now())
  on conflict (id) do update set
    content = excluded.content,
    revision = excluded.revision,
    published_by = excluded.published_by,
    published_at = excluded.published_at;

  return next_revision;
end;
$$;

revoke all on function public.publish_site_content() from public, anon;
revoke all on function public.restore_site_content(bigint) from public, anon;
grant execute on function public.publish_site_content() to authenticated;
grant execute on function public.restore_site_content(bigint) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-covers', 'portfolio-covers', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy "public reads portfolio covers"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'portfolio-covers');

create policy "owners upload portfolio covers"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-covers' and (select public.is_site_owner()));

create policy "owners update portfolio covers"
  on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-covers' and (select public.is_site_owner()))
  with check (bucket_id = 'portfolio-covers' and (select public.is_site_owner()));

create policy "owners delete portfolio covers"
  on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-covers' and (select public.is_site_owner()));
