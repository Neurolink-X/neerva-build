-- Additive singleton: no existing marketplace, user or studio records changed.
create table public.brand_theme_settings (
 id smallint primary key default 1 check (id = 1),
 primary_color text not null default '#254538' check (primary_color in ('#254538','#173653','#303942','#12504C','#373B73','#50372E')),
 accent_color text not null default '#BA5736' check (accent_color in ('#BA5736','#9B432A','#855819','#9C363A','#245F83','#28644C')),
 version integer not null default 1 check (version > 0),
 updated_at timestamptz not null default now()
);
alter table public.brand_theme_settings enable row level security;
revoke all on public.brand_theme_settings from public, anon, authenticated;
grant select on public.brand_theme_settings to anon, authenticated;
grant update (primary_color, accent_color, version, updated_at) on public.brand_theme_settings to authenticated;
create policy brand_theme_public_read on public.brand_theme_settings for select to anon, authenticated using (id = 1);
create policy brand_theme_admin_update on public.brand_theme_settings for update to authenticated
 using (id = 1 and (select public.has_platform_role(array['admin','super_admin']::public.platform_role[])) and (select public.neerva_account_access_allowed()))
 with check (id = 1 and (select public.has_platform_role(array['admin','super_admin']::public.platform_role[])) and (select public.neerva_account_access_allowed()));
insert into public.brand_theme_settings (id) values (1);
