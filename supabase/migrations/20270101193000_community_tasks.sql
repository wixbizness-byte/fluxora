-- Contributions require editorial review and are separate from event-count missions.
create table public.community_tasks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('Prompt','Product video','Bug report','Canvas test','Creative challenge')),
  title text not null check (length(title) between 3 and 90),
  brief text not null check (length(brief) between 12 and 1500),
  photo_required boolean not null default false,
  days integer not null check (days between 1 and 30),
  award_limit integer not null check (award_limit between 1 and 500),
  awarded integer not null default 0 check (awarded between 0 and award_limit),
  active boolean not null default false,
  owner_email text not null,
  created_at timestamptz not null default now(),
  ends_at timestamptz not null check (ends_at > created_at)
);
create table public.community_entries (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.community_tasks(id),
  member_id uuid references public.members(id) on delete set null,
  account_key text not null,
  note text check (length(note) between 20 and 4000),
  photo text check (length(photo) <= 700000),
  fingerprint text not null,
  screening text check (length(screening)<=500),
  state text not null default 'pending' check (state in ('pending','approved','declined','closed','expired')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer text,
  expires_at timestamptz,
  unique (task_id,member_id),
  unique (task_id,account_key),
  unique (task_id,fingerprint)
);
create index community_entry_history on public.community_entries(member_id,submitted_at desc);
create index community_entry_queue on public.community_entries(state,submitted_at);
alter table public.community_tasks enable row level security;
alter table public.community_entries enable row level security;
revoke all on public.community_tasks,public.community_entries from public,anon,authenticated,service_role;
grant select,insert,update(active,awarded) on public.community_tasks to service_role;
grant select,insert,update(screening,state,reviewer,reviewed_at,expires_at,note,photo) on public.community_entries to service_role;

-- All identities come from the server session. Serialise writes by task, then member.
create function public.community_can_enter(p_member uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select exists(select 1 from public.members m where m.id=p_member
    -- Some expired Free accounts retain a duration in the status column.
    -- Active access and paid origins are ruled out by the shared checks below.
    and lower(btrim(m.status::text)) in ('inactive','active','expired','3 hours','1 day',
      '1 week','2 weeks','3 weeks','1 month','3 months','6 months','1 year',
      'google_trial','referral_trial')
    and not coalesce(m.is_admin,false)
    and (public.daily_free_tool_eligibility_v1(m.id)->>'eligible')='true'
    and public.resolve_effective_access(m.id)->>'effectiveLabel'='Public')
$$;

create function public.community_submit(p_task uuid,p_member uuid,p_email text,p_note text,p_photo text,p_fingerprint text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  t public.community_tasks;
  eid uuid;
begin
  select * into t from public.community_tasks where id=p_task for update;
  if not found or not t.active or t.ends_at<=clock_timestamp() or t.awarded>=t.award_limit then
    return '{"error":"This task is closed."}';
  end if;
  perform 1 from public.members where id=p_member and gmail=p_email for update;
  if not found or not public.community_can_enter(p_member) then
    return '{"error":"Only eligible Free accounts can enter."}';
  end if;
  if length(btrim(coalesce(p_note,''))) not between 20 and 4000 or
    (t.photo_required and nullif(p_photo,'') is null) then
    return '{"error":"Include your response and any required screenshot."}';
  end if;
  if (select count(*) from public.community_entries where member_id=p_member
       and submitted_at>now()-interval '24 hours')>=5 then
    return '{"error":"You can send five entries in 24 hours. Try again later."}';
  end if;
  insert into public.community_entries(task_id,member_id,account_key,note,photo,fingerprint)
    values(p_task,p_member,encode(sha256(convert_to(p_email,'UTF8')),'hex'),p_note,p_photo,p_fingerprint)
    on conflict do nothing returning id into eid;
  if eid is null then return '{"error":"This account or submission already entered this task."}'; end if;
  return jsonb_build_object('id',eid,'title',t.title,'brief',t.brief,'kind',t.kind);
end $$;

create function public.community_decide(p_entry uuid,p_reviewer text,p_approve boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  t public.community_tasks;
  e public.community_entries;
  until_at timestamptz;
begin
  select * into t from public.community_tasks where id=(
    select task_id from public.community_entries where id=p_entry) for update;
  select * into e from public.community_entries where id=p_entry for update;
  if not found or e.state<>'pending' or e.submitted_at<=now()-interval '30 days' then
    return '{"error":"This entry has already closed."}';
  end if;
  -- Pausing intake or passing the closing date does not invalidate on-time entries.
  if p_approve then
    if t.awarded>=t.award_limit then return '{"error":"All awards have been issued."}'; end if;
    perform 1 from public.members m where m.id=e.member_id
      and encode(sha256(convert_to(m.gmail,'UTF8')),'hex')=e.account_key
      and m.gmail<>p_reviewer for update;
    if not found or not public.community_can_enter(e.member_id) then
      return '{"error":"Account unavailable or no longer Free. No Premium was issued."}';
    end if;
    until_at:=now()+make_interval(days=>t.days);
    update public.members set premium_promo_expires_at=until_at where id=e.member_id;
    update public.community_tasks set awarded=awarded+1 where id=t.id;
    if t.awarded+1=t.award_limit then
      update public.community_entries set state='closed',reviewed_at=now(),note=null,photo=null,screening=null
        where task_id=t.id and id<>e.id and state='pending';
    end if;
  end if;
  update public.community_entries set state=case when p_approve then 'approved' else 'declined' end,
    reviewer=p_reviewer,reviewed_at=now(),expires_at=until_at,photo=null,note=null,screening=null where id=e.id;
  return jsonb_build_object('ok',true,'expires_at',until_at);
end $$;

revoke all on function public.community_can_enter(uuid),public.community_submit(uuid,uuid,text,text,text,text),
  public.community_decide(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.community_can_enter(uuid),public.community_submit(uuid,uuid,text,text,text,text),
  public.community_decide(uuid,text,boolean) to service_role;

select cron.schedule('expire-community-evidence','17 * * * *',$job$
  update public.community_entries set state='expired',photo=null,note=null,screening=null,reviewed_at=now()
  where state='pending' and submitted_at<=now()-interval '30 days';
$job$);

-- Roll back synthetic members, tasks and awards before committing the migration.
do $test$
declare
  a text := 'task-'||gen_random_uuid()||'@example.invalid';
  b text := 'task-'||gen_random_uuid()||'@example.invalid';
  code text := upper(left(gen_random_uuid()::text,6));
  mid uuid;
  second_id uuid;
  tid uuid;
  entry uuid;
  other uuid;
  answer jsonb;
begin
  if has_table_privilege('anon','public.community_entries','select')
    or has_table_privilege('authenticated','public.community_entries','insert')
    or has_function_privilege('authenticated','public.community_decide(uuid,text,boolean)','execute')
    or not has_function_privilege('service_role','public.community_submit(uuid,uuid,text,text,text,text)','execute')
    then raise exception 'unexpected privileges'; end if;
  begin
    perform public.finish_creator_setup(a,code,jsonb_build_object('name','Task fixture','username','fixture_'||left(gen_random_uuid()::text,8)));
    perform public.finish_creator_setup(b,upper(left(gen_random_uuid()::text,6)),jsonb_build_object('name','Task fixture','username','fixture_'||left(gen_random_uuid()::text,8)));
    select id into strict mid from public.members where gmail=a;
    select id into strict second_id from public.members where gmail=b;
    insert into public.community_tasks(kind,title,brief,days,award_limit,owner_email,ends_at)
      values ('Prompt','Test','Synthetic test brief',2,1,'staff@example.invalid',now()+interval '1 day') returning id into tid;
    if public.community_submit(tid,mid,a,'First synthetic entry',null,'a') ? 'id' then raise exception 'draft'; end if;
    update public.community_tasks set active=true where id=tid;
    if public.community_submit(tid,mid,b,'First synthetic entry',null,'a') ? 'id' then raise exception 'identity'; end if;
    entry:=(public.community_submit(tid,mid,a,'First synthetic entry',null,'a')->>'id')::uuid;
    if entry is null or public.community_submit(tid,mid,a,'First synthetic entry',null,'b') ? 'id'
      or public.community_submit(tid,second_id,b,'First synthetic entry',null,'a') ? 'id'
      then raise exception 'deduplication'; end if;
    other:=(public.community_submit(tid,second_id,b,'Second synthetic entry',null,'b')->>'id')::uuid;
    if other is null then raise exception 'second entry'; end if;
    update public.members set status='blocked' where id=mid;
    if public.community_decide(entry,b,true) ? 'ok' then raise exception 'blocked account'; end if;
    update public.members set status='active',tier='Premium' where id=mid;
    if public.community_decide(entry,b,true) ? 'ok' then raise exception 'paid account'; end if;
    update public.members set status='inactive',tier='Member' where id=mid;
    answer:=public.community_decide(entry,'staff@example.invalid',true);
    if (answer->>'ok') is distinct from 'true' or
      public.resolve_effective_access(mid)->>'effectiveLabel' is distinct from 'Premium' or
      not exists(select 1 from public.members where id=mid and access_code=code and premium_promo_expires_at=now()+interval '2 days')
      or public.community_decide(entry,b,true) ? 'ok'
      or public.community_decide(other,a,true) ? 'ok'
      or exists(select 1 from public.community_entries where task_id=tid and note is not null)
      or not exists(select 1 from public.community_entries where id=other and state='closed')
      then raise exception 'grant, cap or evidence cleanup failed'; end if;
    raise sqlstate 'FX001' using message='roll back fixtures';
  exception when sqlstate 'FX001' then null;
  end;
  if exists(select 1 from public.members where gmail in (a,b)) then raise exception 'retained fixture'; end if;
end $test$;
