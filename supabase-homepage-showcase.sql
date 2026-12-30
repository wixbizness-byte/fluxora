create table public.homepage_showcase (
 id text primary key check (id='main'),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 10)
);
alter table public.homepage_showcase enable row level security;
revoke all on public.homepage_showcase from public, anon, authenticated;
grant select on public.homepage_showcase to anon, authenticated;
grant update(items) on public.homepage_showcase to authenticated;
create policy showcase_public on public.homepage_showcase for select to anon,authenticated using (true);
create policy showcase_edit on public.homepage_showcase for update to authenticated using ((select public.is_site_admin())) with check ((select public.is_site_admin()));
insert into public.homepage_showcase values ('main','[{"title":"Footwear Studio","category":"Footwear","poster":"/showcase/flat.webp","video":"/showcase/shoes.mp4","destination":"/tools"},{"title":"Street layers","category":"Fashion","poster":"/showcase/4.jpg","video":"","destination":"/prompts"},{"title":"Citrus drop","category":"Beauty","poster":"/showcase/fruit.jpg","video":"/showcase/citrus.mp4","destination":"/tools"},{"title":"The red pair","category":"Footwear","poster":"/showcase/pair.jpg","video":"/showcase/red.mp4","destination":"/tools"},{"title":"Beauty Studio","category":"Beauty","poster":"/showcase/splash.jpg","video":"/showcase/beauty.mp4","destination":"/tools"}]'::jsonb);
