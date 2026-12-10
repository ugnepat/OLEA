-- ============================================================================
-- Marketing Assistant: login + onboarding schema for Supabase
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to re-run: every statement is idempotent.
-- ============================================================================


-- ── users ───────────────────────────────────────────────────────────────────
-- Passwords live in Supabase Auth (auth.users). This table mirrors the public
-- parts (id, email, created_at) so the app and future features can join on it.

create table if not exists public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

drop policy if exists "Users can read their own row" on public.users;
create policy "Users can read their own row"
  on public.users for select to authenticated
  using ((select auth.uid()) = id);

grant select on public.users to authenticated;

-- Copy every new auth user into public.users, and keep the email in sync.
create or replace function public.handle_auth_user_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, created_at)
  values (new.id, coalesce(new.email, ''), new.created_at)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_change();

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_auth_user_change();

-- Backfill users who signed up before this script ran.
insert into public.users (id, email, created_at)
select id, coalesce(email, ''), created_at from auth.users
on conflict (id) do nothing;


-- ── companies ───────────────────────────────────────────────────────────────
-- One row per founder. Limits match src/onboarding/config.ts: the browser
-- validates first, and these constraints are the final guarantee.

create table if not exists public.companies (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references public.users (id) on delete cascade,
  industries          text[] not null default '{}',
  other_industry      text,
  website_url         text,
  instagram_handle    text,
  logo_url            text,
  name                text,
  profile_picture_url text,
  description         text,
  biggest_problem     text,
  -- 1–3 = the step to resume at, 4 = onboarding finished
  onboarding_step     smallint not null default 1,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint companies_industries_valid check (
    industries <@ array['food_beverage', 'tech_software', 'fashion_apparel', 'health_wellness',
                        'beauty', 'education', 'retail', 'services', 'other']::text[]
  ),
  constraint companies_other_industry_length check (char_length(other_industry) between 1 and 60),
  constraint companies_website_format check (website_url ~* '^https?://' and char_length(website_url) <= 2048),
  constraint companies_instagram_format check (instagram_handle ~ '^[a-z0-9._]{1,30}$'),
  constraint companies_name_length check (char_length(name) between 1 and 80),
  constraint companies_description_length check (char_length(description) between 1 and 500),
  constraint companies_problem_length check (char_length(biggest_problem) between 1 and 300),
  constraint companies_step_range check (onboarding_step between 1 and 4),
  -- A finished profile must actually be complete.
  constraint companies_complete_when_finished check (
    onboarding_step < 4
    or (cardinality(industries) > 0 and name is not null and description is not null and biggest_problem is not null)
  )
);

-- Stamp updated_at, and never let progress move backwards (e.g. after Back + Next).
create or replace function public.companies_before_update()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.onboarding_step := greatest(old.onboarding_step, new.onboarding_step);
  return new;
end;
$$;

drop trigger if exists companies_before_update on public.companies;
create trigger companies_before_update
  before update on public.companies
  for each row execute function public.companies_before_update();

alter table public.companies enable row level security;

drop policy if exists "Read own company" on public.companies;
create policy "Read own company"
  on public.companies for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Create own company" on public.companies;
create policy "Create own company"
  on public.companies for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Update own company" on public.companies;
create policy "Update own company"
  on public.companies for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.companies to authenticated;


-- ── storage: logos and profile pictures ─────────────────────────────────────
-- Files go to object storage; only their public URLs are saved in companies.
-- Path layout: <user id>/<kind>-<timestamp>.<ext>, e.g. 8f3c…/logo-1733822400000.png

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-assets', 'company-assets', true, 5242880, array['image/png', 'image/jpeg', 'image/svg+xml'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket: anyone with the URL can view. Only the owner can write, and only
-- inside the folder named after their user id.
drop policy if exists "Company assets: upload to own folder" on storage.objects;
create policy "Company assets: upload to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'company-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Company assets: update own files" on storage.objects;
create policy "Company assets: update own files"
  on storage.objects for update to authenticated
  using (bucket_id = 'company-assets' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'company-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Company assets: delete own files" on storage.objects;
create policy "Company assets: delete own files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'company-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
