-- A number that is wrong or dead after Accept: report within 7 days, admin checks, full refund.
alter table public.contact_unlocks
  add column reported_at timestamptz,
  add column report_reason text check (report_reason in ('wrong', 'off', 'no_answer')),
  add column report_result text check (report_result in ('refunded', 'number_ok')),
  add column report_note text;
create index contact_unlocks_open_reports_idx on public.contact_unlocks (reported_at) where reported_at is not null and report_result is null;

create or replace function public.report_unlock_number(_unlock uuid, _reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required' using errcode = 'TS401'; end if;
  if _reason is null or _reason not in ('wrong', 'off', 'no_answer') then raise exception 'bad reason' using errcode = 'TS422'; end if;
  update public.contact_unlocks set reported_at = now(), report_reason = _reason
   where id = _unlock and requester_id = auth.uid() and status = 'accepted' and reported_at is null
     and responded_at > now() - interval '7 days';
  if not found then raise exception 'cannot report this unlock' using errcode = 'TS404'; end if;
end $$;

create or replace function public.admin_resolve_unlock_report(_unlock uuid, _refund boolean, _note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare _u public.contact_unlocks;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if _refund is null then raise exception 'choose an outcome'; end if;
  update public.contact_unlocks
     set report_result = case when _refund then 'refunded' else 'number_ok' end, report_note = left(_note, 200),
         status = case when _refund then 'cancelled' else status end
   where id = _unlock and reported_at is not null and report_result is null returning * into _u;
  if not found then raise exception 'no open report'; end if;
  if _refund then
    update public.payment_requests set status = 'refund_due' where id = _u.payment_request_id and status = 'approved';
    perform private.notify(_u.requester_id, 'refund', 'নম্বরের সমস্যা যাচাই হয়েছে', 'আপনার পুরো টাকা ফেরত দেওয়া হবে (যে bKash নম্বর থেকে পাঠিয়েছিলেন)।', json_build_object('unlock_id', _unlock)::jsonb);
  else
    perform private.notify(_u.requester_id, 'contact_unlocked', 'নম্বর যাচাই করা হয়েছে', coalesce('TSC জানিয়েছে: ' || nullif(trim(left(_note, 200)), '') || '। ', '') || 'নম্বরটা চালু আছে, আরেকবার চেষ্টা করুন। দরকার হলে WhatsApp-এ TSC-কে জানান।', json_build_object('unlock_id', _unlock)::jsonb);
  end if;
  perform public.log_admin_action('unlock_report_resolved', 'contact_unlocks', _unlock, json_build_object('refund', _refund, 'note', _note)::jsonb);
end $$;

create or replace function public.my_unlocks() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.created_at desc), '[]') from (
    select u.id, u.status, u.created_at, u.expires_at, u.responded_at, u.payment_request_id,
           p.status as payment_status, p.amount_bdt, u.reported_at, u.report_result,
           (u.status = 'accepted' and u.reported_at is null and u.responded_at > now() - interval '7 days') as can_report,
           private.person_card(u.target_id) as person,
           case when u.status = 'accepted' then private.contact_phone(u.target_id) end as phone
    from public.contact_unlocks u
    left join public.payment_requests p on p.id = u.payment_request_id
    where u.requester_id = auth.uid()
  ) x
$$;

create or replace function public.admin_unlock_reports() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else coalesce((select json_agg(x order by x.reported_at) from (
    select u.id, u.reported_at, u.report_reason, p.amount_bdt, private.person_card(u.requester_id) as requester, private.contact_phone(u.requester_id) as requester_phone,
           private.person_card(u.target_id) as target, private.contact_phone(u.target_id) as target_phone
    from public.contact_unlocks u left join public.payment_requests p on p.id = u.payment_request_id
    where u.reported_at is not null and u.report_result is null
  ) x), '[]') end
$$;

create or replace function public.admin_payment_counts() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'pending_with_proof', (select count(*) from public.payment_requests where status = 'pending' and (trx_id is not null or amount_bdt = 0)),
    'pending_no_proof', (select count(*) from public.payment_requests where status = 'pending' and trx_id is null and amount_bdt > 0),
    'refund_due', (select count(*) from public.payment_requests where status = 'refund_due'),
    'reported', (select count(*) from public.contact_unlocks where reported_at is not null and report_result is null)) end
$$;

revoke all on function public.report_unlock_number(uuid, text), public.admin_resolve_unlock_report(uuid, boolean, text), public.admin_unlock_reports() from public, anon;
grant execute on function public.report_unlock_number(uuid, text), public.admin_resolve_unlock_report(uuid, boolean, text), public.admin_unlock_reports() to authenticated;
