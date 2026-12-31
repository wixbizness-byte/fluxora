-- Public playback, admin-only uploads and publishing. No initial video.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('onboarding-video','onboarding-video',true,31457280,array['video/mp4']);
create policy "Onboarding video insert" on storage.objects for insert to authenticated
with check (bucket_id='onboarding-video' and (select public.is_site_admin()));
create policy "Onboarding video select" on storage.objects for select to authenticated
using (bucket_id='onboarding-video' and (select public.is_site_admin()));
create policy "Onboarding video update" on storage.objects for update to authenticated
using (bucket_id='onboarding-video' and (select public.is_site_admin()))
with check (bucket_id='onboarding-video' and (select public.is_site_admin()));
create table public.onboarding_video (
 id text primary key check(id='main'),
 filename text check(filename ~ '^[a-f0-9-]{36}[.]mp4$')
);
insert into public.onboarding_video values ('main',null);
alter table public.onboarding_video enable row level security;
revoke all on public.onboarding_video from public,anon,authenticated;
grant select on public.onboarding_video to anon,authenticated,service_role;
grant update(filename) on public.onboarding_video to authenticated;
create policy onboarding_read on public.onboarding_video for select using(true);
create policy onboarding_publish on public.onboarding_video for update to authenticated
using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

-- Only the authenticated Google server action can submit setup data.
create table public.onboarding_attempts (
 account text primary key, started timestamptz not null, attempts integer not null
);
alter table public.onboarding_attempts enable row level security;
revoke all on public.onboarding_attempts from public,anon,authenticated;
grant select,insert,update,delete on public.onboarding_attempts to service_role;
create function public.finish_creator_setup(p_email text,p_code text,p_profile jsonb)
returns text language plpgsql security invoker set search_path=''
as $$
declare
  v_email text := lower(btrim(p_email));
  account_key text := md5(v_email);
  tries integer;
  has_member boolean;
  has_profile boolean;
begin
  if v_email is null or position('@' in v_email)<2 then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtext('google-trial-v2:' || v_email));
  select exists(select 1 from public.members where lower(gmail)=v_email) into has_member;
  select exists(select 1 from public.profiles where email=v_email) into has_profile;
  if not has_member and (p_code is null or p_code !~ '^[A-Za-z0-9]{4,6}$') then return 'invalid'; end if;
  if not has_profile and (coalesce(p_profile->>'username','') !~ '^[a-z0-9][a-z0-9_-]{1,29}[a-z0-9]$'
     or length(btrim(coalesce(p_profile->>'name',''))) not between 1 and 60) then return 'profile'; end if;
  if not has_member then
    insert into public.onboarding_attempts as a values(account_key,now(),1)
    on conflict(account) do update set
      attempts=case when a.started<now()-interval '10 minutes' then 1 else a.attempts+1 end,
      started=case when a.started<now()-interval '10 minutes' then now() else a.started end
    returning attempts into tries;
    if tries>10 then return 'slow'; end if;
    if exists(select 1 from public.members where lower(master_code)=lower(p_code) or lower(access_code)=lower(p_code))
    then return 'unavailable'; end if;
  end if;
  begin
    if not has_profile then
      insert into public.profiles(email,username,display_name,bio,avatar_url,show_progression_public,show_in_progression_leaderboard)
      values(v_email,p_profile->>'username',btrim(p_profile->>'name'),left(coalesce(p_profile->>'bio',''),280),
        p_profile->>'avatar',coalesce((p_profile->>'share')::boolean,false),coalesce((p_profile->>'share')::boolean,false));
    end if;
    if not has_member then
      -- A code by itself must never activate a plan or prevent a future trial.
      insert into public.members(gmail,access_code,tier,status,max_devices)
      values(v_email,upper(p_code),'Member','inactive',2);
      delete from public.onboarding_attempts where account=account_key;
    end if;
  exception when unique_violation then
    if not has_profile and exists(select 1 from public.profiles where username=p_profile->>'username') then return 'username'; end if;
    return 'unavailable';
  end;
  return case when has_member then 'existing' else 'created' end;
end;
$$;
revoke all on function public.finish_creator_setup(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.finish_creator_setup(text,text,jsonb) to service_role;
