-- MathSprint: the exam (and its prizes) are free for everyone; the Preparation Companion is a separate,
-- optional purchase that has nothing to do with entering or winning. Mahmud (2026-12-31): every price must be
-- fully halal — a paid entry into a prize contest is doubtful, so entry no longer costs anything.

alter table public.ms_registrations
  add column if not exists companion_status text not null default 'none'
    check (companion_status in ('none', 'awaiting_payment', 'payment_review', 'paid')),
  add column if not exists companion_payment_id uuid references public.payment_requests (id);

-- Carry over: whoever paid has the Companion; everyone who started registering is now simply registered.
update public.ms_registrations r set
  companion_payment_id = r.payment_request_id,
  companion_status = case
    when r.status = 'registered' and r.payment_request_id is not null then 'paid'
    when r.status = 'payment_review' then 'payment_review'
    when r.status = 'awaiting_payment' and r.payment_request_id is not null then 'awaiting_payment'
    else 'none' end,
  status = case when r.status in ('awaiting_payment', 'payment_review') then 'registered' else r.status end
where r.status <> 'cancelled';
alter table public.ms_registrations alter column status set default 'registered';

-- Registration: free, instant.
create or replace function public.ms_register(_edition text, _p jsonb, _voucher uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  _me uuid := auth.uid();
  _e public.ms_editions;
  _tier text := _p ->> 'tier';
  _phone text := regexp_replace(coalesce(_p ->> 'guardian_phone', ''), '[^0-9]', '', 'g');
  _r public.ms_registrations;
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  select * into _e from public.ms_editions where code = _edition and is_published;
  if not found then raise exception 'edition not found' using errcode = 'TS404'; end if;
  if now() < _e.reg_opens_at or now() > _e.reg_closes_at then raise exception 'registration is closed' using errcode = 'TS423'; end if;
  if _tier not in ('junior', 'mid', 'senior') then raise exception 'bad tier'; end if;
  if _phone !~ '^(88)?01[3-9][0-9]{8}$' then raise exception 'invalid phone' using errcode = 'TS422'; end if;
  _phone := right(_phone, 11);
  if exists (select 1 from public.ms_registrations where edition = _edition and guardian_phone = _phone and user_id <> _me and status <> 'cancelled') then
    raise exception 'this guardian phone is already registered' using errcode = 'TS409';
  end if;
  select * into _r from public.ms_registrations where edition = _edition and user_id = _me;
  if found then
    -- Details can be corrected until the exam; the tier is locked once a Companion was bought for it.
    update public.ms_registrations set
        tier = case when companion_status = 'none' then _tier else tier end,
        full_name = trim(_p ->> 'full_name'), current_class = _p ->> 'current_class',
        institution_name = _p ->> 'institution_name', guardian_phone = _phone, status = 'registered'
      where id = _r.id returning * into _r;
  else
    insert into public.ms_registrations (edition, user_id, tier, full_name, current_class, institution_name, guardian_phone, status)
    values (_edition, _me, _tier, trim(_p ->> 'full_name'), _p ->> 'current_class', _p ->> 'institution_name', _phone, 'registered') returning * into _r;
    perform private.notify(_me, 'mathsprint', 'MathSprint registration সম্পন্ন 🎉',
      'পরীক্ষার দিন সময়মতো চলে আসুন। প্রস্তুতির জন্য চাইলে Preparation Companion নিতে পারেন, পরীক্ষায় অংশ নিতে এটা লাগে না।', jsonb_build_object('edition', _edition));
  end if;
  return json_build_object('registration_id', _r.id, 'status', _r.status);
end $$;

-- Optional Companion purchase.
create or replace function public.ms_buy_companion(_registration uuid, _voucher uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare _r public.ms_registrations; _pay public.payment_requests;
begin
  select * into _r from public.ms_registrations where id = _registration and user_id = auth.uid() and status = 'registered' for update;
  if not found then raise exception 'not registered' using errcode = 'TS403'; end if;
  if _r.companion_status in ('paid', 'payment_review') then
    return json_build_object('payment_request_id', _r.companion_payment_id, 'companion_status', _r.companion_status);
  end if;
  if _r.companion_payment_id is not null and exists (select 1 from public.payment_requests where id = _r.companion_payment_id and status = 'pending') then
    return json_build_object('payment_request_id', _r.companion_payment_id, 'companion_status', _r.companion_status);
  end if;
  _pay := public.create_payment_request('mathsprint_' || _r.tier, 'ms_registrations', _r.id, _voucher);
  update public.ms_registrations set companion_payment_id = _pay.id,
         companion_status = case when _pay.amount_bdt = 0 then 'payment_review' else 'awaiting_payment' end
   where id = _r.id;
  return json_build_object('payment_request_id', _pay.id, 'amount_bdt', _pay.amount_bdt);
end $$;

-- Kept for older clients: now the same as buying the Companion.
create or replace function public.ms_renew_payment(_registration uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  return (public.ms_buy_companion(_registration) ->> 'payment_request_id')::uuid;
end $$;

create or replace function private.after_ms_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare _r public.ms_registrations;
begin
  if new.service_code not like 'mathsprint_%' then return new; end if;
  if tg_op = 'UPDATE' and new.trx_id is not null and old.trx_id is null then
    update public.ms_registrations set companion_status = 'payment_review' where companion_payment_id = new.id and companion_status = 'awaiting_payment';
  end if;
  if tg_op = 'UPDATE' and old.status = 'pending' and new.status <> 'pending' then
    select * into _r from public.ms_registrations where id = new.ref_id;
    if new.status = 'approved' then
      update public.ms_registrations set companion_status = 'paid' where id = _r.id;
      perform private.notify(_r.user_id, 'mathsprint', 'Preparation Companion তৈরি 📘',
        'MathSprint পেজ থেকে এখন download করতে পারবেন।', jsonb_build_object('edition', _r.edition));
    elsif new.status = 'rejected' then
      update public.ms_registrations set companion_status = 'awaiting_payment' where id = _r.id;
      update public.payment_requests set trx_id = null where id = new.id;
      perform private.notify(_r.user_id, 'payment', 'Payment যাচাই করা যায়নি',
        coalesce('কারণ: ' || new.admin_note || '। ', '') || 'TrxID আর নম্বর আবার মিলিয়ে দেখে নতুন করে জমা দিন।', jsonb_build_object('edition', _r.edition));
    end if;
  end if;
  return new;
end $$;

-- Companion files: only for those who bought it.
create or replace function public.can_read_file(_key text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare _me uuid := auth.uid();
begin
  if _me is null then return false; end if;
  if private.is_admin() then return true; end if;
  if _key like 'mathsprint/%' then
    return exists (select 1 from public.ms_attempts a join public.ms_questions q on q.id = a.paper[a.current_index + 1]
                   where a.user_id = _me and a.status = 'in_progress' and q.image_key = _key)
        or exists (select 1 from public.ms_registrations r join public.ms_editions e on e.code = r.edition
                   where r.user_id = _me and r.companion_status = 'paid' and e.companion_keys ->> r.tier = _key);
  end if;
  if exists (select 1 from public.media_files where key = _key and owner_id = _me) then return true; end if;
  if position(_me::text in _key) > 0 then return true; end if;
  return false;
end $$;

create or replace function public.ms_overview() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'editions', (select coalesce(json_agg(json_build_object('code', e.code, 'label', e.label, 'reg_opens_at', e.reg_opens_at, 'reg_closes_at', e.reg_closes_at,
                   'exam_at', e.exam_at, 'late_start_minutes', e.late_start_minutes, 'seconds_per_question', e.seconds_per_question,
                   'questions_per_paper', e.questions_per_paper, 'tiers', e.tiers, 'prizes', e.prizes, 'results_published', e.results_published,
                   'registered', (select count(*) from public.ms_registrations r where r.edition = e.code and r.status = 'registered'))
                 order by e.exam_at desc), '[]') from public.ms_editions e where e.is_published),
    'prices', (select json_object_agg(replace(code, 'mathsprint_', ''), price_bdt) from public.service_prices where code like 'mathsprint_%' and is_active),
    'free_entry', true,
    'me', (select json_agg(json_build_object('edition', r.edition, 'tier', r.tier, 'status', r.status, 'registration_id', r.id,
             'payment_request_id', r.companion_payment_id, 'companion_status', r.companion_status,
             'attempt', (select json_build_object('id', a.id, 'status', a.status, 'score', a.score, 'total_ms', a.total_ms, 'rank', a.rank)
                         from public.ms_attempts a where a.user_id = r.user_id and a.edition = r.edition)))
           from public.ms_registrations r where r.user_id = auth.uid())
  )
$$;

revoke all on function private.after_ms_payment() from public, anon, authenticated;
revoke all on function public.ms_buy_companion(uuid, uuid) from public, anon;
grant execute on function public.ms_buy_companion(uuid, uuid) to authenticated;
