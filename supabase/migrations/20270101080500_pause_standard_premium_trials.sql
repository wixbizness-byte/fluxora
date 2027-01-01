-- Pause service access to both standard claim entry points. Keep their
-- implementations and all prior entitlements for a reversible pause.
revoke execute on function public.claim_google_trial(text) from service_role;
revoke execute on function public.claim_google_trial_v2(text) from service_role;

CREATE OR REPLACE FUNCTION public.daily_free_tool_eligibility_v1(input_member_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_member public.members%rowtype;
  v_access jsonb;
  v_has_trial boolean := false;
  v_origin text;
  v_admin boolean := false;
begin
  select * into v_member
  from public.members m
  where m.id = input_member_id
  limit 1;

  if not found then
    return jsonb_build_object('eligible', false, 'reason', 'member_not_found');
  end if;

  select exists(
    select 1
    from public.trial_entitlements te
    where te.member_id = v_member.id
      and te.trial_type in ('google_v2','google_legacy','referral_trial')
  ) into v_has_trial;

  -- finish_creator_setup creates a neutral account with a personal code.
  -- Daily codes stay Tool-only and still use the existing shared quota.
  if not v_has_trial and not (
    v_member.tier::text = 'Member' and coalesce(v_member.status,'') = 'inactive'
    and v_member.access_origin is null and v_member.expires_at is null
  ) then
    return jsonb_build_object('eligible', false, 'reason', 'no_free_trial_history');
  end if;

  v_access := public.resolve_effective_access(v_member.id);
  v_origin := lower(btrim(coalesce(v_member.access_origin,'')));

  v_admin :=
    coalesce(v_member.is_admin,false)
    or exists(
      select 1
      from public.site_admins sa
      join auth.users u on u.id = sa.user_id
      where lower(coalesce(u.email,'')) = lower(v_member.gmail)
    );

  if v_admin then
    return jsonb_build_object('eligible', false, 'reason', 'admin');
  end if;

  if v_origin = any(array['paid','manual_paid','legacy_paid']::text[]) then
    return jsonb_build_object('eligible', false, 'reason', 'paid_account');
  end if;

  if coalesce((v_access->>'baseActive')::boolean,false)
     or coalesce((v_access->>'trialTimerActive')::boolean,false)
     or coalesce((v_access->>'premiumPromotionActive')::boolean,false)
     or coalesce((v_access->>'creatorPreviewActive')::boolean,false) then
    return jsonb_build_object('eligible', false, 'reason', 'active_access', 'access', v_access);
  end if;

  return jsonb_build_object(
    'eligible', true,
    'reason', case when v_has_trial then 'expired_free_access' else 'free_account' end,
    'memberId', v_member.id,
    'gmail', lower(v_member.gmail),
    'access', v_access
  );
end;
$function$;

-- A failed assertion rolls back this migration. The test account never persists.
do $check$
declare
  addr text := 'setup-' || gen_random_uuid()::text || '@example.invalid';
  mid uuid;
  daily jsonb;
  result text;
begin
  if has_function_privilege('service_role','public.claim_google_trial(text)','execute')
    or has_function_privilege('service_role','public.claim_google_trial_v2(text)','execute')
    or not has_function_privilege('service_role','public.claim_referral_trial_guarded(uuid,text)','execute')
    or not has_function_privilege('service_role','public.claim_resource_trial_campaign(text,text)','execute')
    then raise exception 'unexpected claim privileges'; end if;
  begin
    result := public.finish_creator_setup(addr,upper(left(gen_random_uuid()::text,6)),
        jsonb_build_object('name','Temporary fixture','username','fixture_'||left(gen_random_uuid()::text,8)));
    if result is distinct from 'created' then raise exception 'setup failed %', result; end if;
    select id into strict mid from public.members where gmail=addr;
    daily := public.issue_daily_free_tool_code_v1(addr);
    if (daily->>'eligible') is distinct from 'true' or (daily->>'remaining') is distinct from '20'
      or (daily->>'scope') is distinct from 'tools_only' or (daily->>'code') is null
      or (public.issue_daily_free_tool_code_v1(addr)->>'code') is distinct from (daily->>'code')
      or (public.resolve_effective_access(mid)->>'effectiveLabel') is distinct from 'Public'
      or exists(select 1 from public.trial_entitlements where member_id=mid)
      then raise exception 'Free account eligibility failed (%)',daily->>'reason'; end if;
    update public.members set status='blocked' where id=mid;
    if (public.daily_free_tool_eligibility_v1(mid)->>'eligible') is distinct from 'false' then raise exception 'blocked'; end if;
    update public.members set tier='Premium',status='active' where id=mid;
    if (public.daily_free_tool_eligibility_v1(mid)->>'eligible') is distinct from 'false'
      or public.resolve_effective_access(mid)->>'effectiveLabel' is distinct from 'Premium' then raise exception 'paid'; end if;
    raise sqlstate 'FX001' using message='roll back synthetic fixture';
  exception when sqlstate 'FX001' then null;
  end;
  if exists(select 1 from public.members where gmail=addr) then raise exception 'unexpected retained fixture'; end if;
end;
$check$;
