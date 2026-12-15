-- MathSprint (ADR 0001): registration = tier's Preparation Companion price, bKash, then a server-paced exam:
-- one question at a time, 60 s each (edition-configurable), per-candidate random paper, no going back,
-- tab-switch strikes (3rd = auto-submit), single device, results + ranks + badges + certificate.
-- Editions 1.0 / 2.0 (old site) are carried over with their registrations, questions, attempts and badges.

create table public.ms_editions (
  code text primary key,
  label text not null,
  reg_opens_at timestamptz not null,
  reg_closes_at timestamptz not null,
  exam_at timestamptz not null,
  late_start_minutes int not null default 10,
  seconds_per_question int not null default 60 check (seconds_per_question between 10 and 600),
  questions_per_paper int not null default 10 check (questions_per_paper between 1 and 50),
  tiers jsonb not null default '{"junior":{"bn":"Junior (১ম–৫ম)","en":"Junior (Class 1–5)"},"mid":{"bn":"Mid (৬ষ্ঠ–৮ম)","en":"Mid (Class 6–8)"},"senior":{"bn":"Senior (৯ম–১২শ)","en":"Senior (Class 9–12)"}}',
  prizes jsonb not null default '{}',          -- {"junior": ["৳2,000", "৳1,000", "৳500"], …} — fixed in advance, paid by TSC
  companion_keys jsonb not null default '{}',  -- {"junior": "mathsprint/<uid>/….pdf", …} private R2 keys
  is_published boolean not null default true,
  results_published boolean not null default false,
  results_published_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.ms_editions enable row level security;
create policy read_published on public.ms_editions for select to anon, authenticated using (is_published or private.is_admin());

create table public.ms_registrations (
  id uuid primary key default gen_random_uuid(),
  edition text not null references public.ms_editions (code) on update cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tier text not null check (tier in ('junior', 'mid', 'senior')),
  full_name text not null,
  current_class text,
  institution_name text,
  guardian_phone text,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'payment_review', 'registered', 'cancelled')),
  payment_request_id uuid references public.payment_requests (id),
  created_at timestamptz not null default now(),
  unique (edition, user_id)
);
create index ms_reg_edition_idx on public.ms_registrations (edition, tier, status);
alter table public.ms_registrations enable row level security;
create policy own_or_admin on public.ms_registrations for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());

create table public.ms_questions (
  id uuid primary key default gen_random_uuid(),
  edition text not null references public.ms_editions (code) on update cascade,
  tier text not null check (tier in ('junior', 'mid', 'senior')),
  image_url text,                   -- public URL (old editions, after results)
  image_key text,                   -- private R2 key (new editions; only served to a candidate at its turn)
  correct_answer text not null check (correct_answer ~ '^[A-E]$'),
  num_options int not null default 4 check (num_options between 2 and 5),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index ms_questions_idx on public.ms_questions (edition, tier);
alter table public.ms_questions enable row level security;  -- no client policy: only RPCs read it

create table public.ms_attempts (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid references public.ms_registrations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  edition text not null references public.ms_editions (code) on update cascade,
  tier text not null,
  paper uuid[] not null default '{}',
  current_index int not null default 0,
  served_at timestamptz,             -- when the current question was served
  device_id text,
  strikes int not null default 0,
  events jsonb not null default '[]',
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'auto_submitted', 'void')),
  flagged boolean not null default false,
  flag_reason text,
  score int not null default 0,
  total_ms int not null default 0,
  rank int,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (edition, user_id)
);
create index ms_attempts_rank_idx on public.ms_attempts (edition, tier, score desc, total_ms);
alter table public.ms_attempts enable row level security;
create policy own_or_admin on public.ms_attempts for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());

create table public.ms_answers (
  attempt_id uuid not null references public.ms_attempts (id) on delete cascade,
  q_index int not null,
  question_id uuid not null references public.ms_questions (id) on delete cascade,
  served_at timestamptz not null,
  answered_at timestamptz,
  selected text,
  is_correct boolean not null default false,
  ms int,
  primary key (attempt_id, q_index)
);
alter table public.ms_answers enable row level security;

create table public.ms_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  edition text not null references public.ms_editions (code) on update cascade,
  tier text not null,
  rank int,
  badge text not null check (badge in ('gold', 'silver', 'bronze', 'cracker', 'competitor')),
  awarded_at timestamptz not null default now(),
  unique (user_id, edition)
);
alter table public.ms_badges enable row level security;
create policy read_all on public.ms_badges for select to anon, authenticated using (true);

-- ── Public info ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_overview() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'editions', (select coalesce(json_agg(json_build_object('code', e.code, 'label', e.label, 'reg_opens_at', e.reg_opens_at, 'reg_closes_at', e.reg_closes_at,
                   'exam_at', e.exam_at, 'late_start_minutes', e.late_start_minutes, 'seconds_per_question', e.seconds_per_question,
                   'questions_per_paper', e.questions_per_paper, 'tiers', e.tiers, 'prizes', e.prizes, 'results_published', e.results_published,
                   'registered', (select count(*) from public.ms_registrations r where r.edition = e.code and r.status = 'registered'))
                 order by e.exam_at desc), '[]') from public.ms_editions e where e.is_published),
    'prices', (select json_object_agg(replace(code, 'mathsprint_', ''), price_bdt) from public.service_prices where code like 'mathsprint_%' and is_active),
    'me', (select json_agg(json_build_object('edition', r.edition, 'tier', r.tier, 'status', r.status, 'registration_id', r.id, 'payment_request_id', r.payment_request_id,
             'attempt', (select json_build_object('id', a.id, 'status', a.status, 'score', a.score, 'total_ms', a.total_ms, 'rank', a.rank)
                         from public.ms_attempts a where a.user_id = r.user_id and a.edition = r.edition)))
           from public.ms_registrations r where r.user_id = auth.uid())
  )
$$;

-- ── Registration ────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_register(_edition text, _p jsonb, _voucher uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  _me uuid := auth.uid();
  _e public.ms_editions;
  _tier text := _p ->> 'tier';
  _phone text := regexp_replace(coalesce(_p ->> 'guardian_phone', ''), '[^0-9]', '', 'g');
  _r public.ms_registrations;
  _pay public.payment_requests;
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  select * into _e from public.ms_editions where code = _edition and is_published;
  if not found then raise exception 'edition not found' using errcode = 'TS404'; end if;
  if now() < _e.reg_opens_at or now() > _e.reg_closes_at then raise exception 'registration is closed' using errcode = 'TS423'; end if;
  if _tier not in ('junior', 'mid', 'senior') then raise exception 'bad tier'; end if;
  if _phone !~ '^(88)?01[3-9][0-9]{8}$' then raise exception 'invalid phone' using errcode = 'TS422'; end if;
  _phone := right(_phone, 11);
  -- One registration per guardian phone per edition (prevents multi-accounting).
  if exists (select 1 from public.ms_registrations where edition = _edition and guardian_phone = _phone and user_id <> _me and status <> 'cancelled') then
    raise exception 'this guardian phone is already registered' using errcode = 'TS409';
  end if;
  select * into _r from public.ms_registrations where edition = _edition and user_id = _me;
  if found and _r.status in ('registered', 'payment_review') then return json_build_object('registration_id', _r.id, 'status', _r.status); end if;
  if found then
    update public.ms_registrations set tier = _tier, full_name = trim(_p ->> 'full_name'), current_class = _p ->> 'current_class',
           institution_name = _p ->> 'institution_name', guardian_phone = _phone, status = 'awaiting_payment' where id = _r.id returning * into _r;
  else
    insert into public.ms_registrations (edition, user_id, tier, full_name, current_class, institution_name, guardian_phone)
    values (_edition, _me, _tier, trim(_p ->> 'full_name'), _p ->> 'current_class', _p ->> 'institution_name', _phone) returning * into _r;
  end if;
  _pay := public.create_payment_request('mathsprint_' || _tier, 'ms_registrations', _r.id, _voucher);
  update public.ms_registrations set payment_request_id = _pay.id, status = case when _pay.amount_bdt = 0 then 'payment_review' else 'awaiting_payment' end where id = _r.id;
  return json_build_object('registration_id', _r.id, 'payment_request_id', _pay.id, 'amount_bdt', _pay.amount_bdt);
end $$;

create or replace function private.after_ms_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare _r public.ms_registrations;
begin
  if new.service_code not like 'mathsprint_%' then return new; end if;
  if tg_op = 'UPDATE' and new.trx_id is not null and old.trx_id is null then
    update public.ms_registrations set status = 'payment_review' where payment_request_id = new.id and status = 'awaiting_payment';
  end if;
  if tg_op = 'UPDATE' and old.status = 'pending' and new.status <> 'pending' then
    select * into _r from public.ms_registrations where id = new.ref_id;
    if new.status = 'approved' then
      update public.ms_registrations set status = 'registered' where id = _r.id;
      perform private.notify(_r.user_id, 'mathsprint', 'MathSprint registration সম্পন্ন 🎉',
        'আপনার Preparation Companion এখন MathSprint পেজে download করা যাবে। পরীক্ষার দিন সময়মতো চলে আসুন!', jsonb_build_object('edition', _r.edition));
    elsif new.status = 'rejected' then
      update public.ms_registrations set status = 'awaiting_payment' where id = _r.id;
      update public.payment_requests set trx_id = null where id = new.id;
      perform private.notify(_r.user_id, 'payment', 'Payment যাচাই করা যায়নি',
        coalesce('কারণ: ' || new.admin_note || '। ', '') || 'TrxID আর নম্বর আবার মিলিয়ে দেখে নতুন করে জমা দিন।', jsonb_build_object('edition', _r.edition));
    end if;
  end if;
  return new;
end $$;
create trigger payment_requests_ms after update on public.payment_requests for each row execute function private.after_ms_payment();

create or replace function public.ms_renew_payment(_registration uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _r public.ms_registrations; _pay public.payment_requests;
begin
  select * into _r from public.ms_registrations where id = _registration and user_id = auth.uid() and status = 'awaiting_payment';
  if not found then raise exception 'nothing to pay'; end if;
  if exists (select 1 from public.payment_requests where id = _r.payment_request_id and status = 'pending') then return _r.payment_request_id; end if;
  _pay := public.create_payment_request('mathsprint_' || _r.tier, 'ms_registrations', _r.id, null);
  update public.ms_registrations set payment_request_id = _pay.id where id = _r.id;
  return _pay.id;
end $$;

-- ── Exam engine ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function private.ms_finish(_a uuid, _status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ms_attempts a set status = _status, finished_at = now(), served_at = null,
         score = (select count(*) from public.ms_answers x where x.attempt_id = a.id and x.is_correct),
         total_ms = (select coalesce(sum(coalesce(x.ms, (select e.seconds_per_question * 1000 from public.ms_editions e where e.code = a.edition))), 0)
                     from public.ms_answers x where x.attempt_id = a.id)
   where a.id = _a and a.status = 'in_progress';
end $$;

-- Current state for the candidate: the question being shown (with its deadline) or the result.
create or replace function private.ms_state(_a uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare _at public.ms_attempts; _e public.ms_editions; _q public.ms_questions; _deadline timestamptz;
begin
  select * into _at from public.ms_attempts where id = _a;
  select * into _e from public.ms_editions where code = _at.edition;
  -- Time ran out on the current question → record a blank and move on (possibly several, if the tab was closed).
  while _at.status = 'in_progress' and _at.served_at is not null and now() > _at.served_at + make_interval(secs => _e.seconds_per_question + 2) loop
    update public.ms_answers set answered_at = null where attempt_id = _a and q_index = _at.current_index and answered_at is null;
    update public.ms_attempts set current_index = current_index + 1,
           served_at = case when current_index + 1 < cardinality(paper) then served_at + make_interval(secs => _e.seconds_per_question) end
     where id = _a returning * into _at;
    if _at.current_index >= cardinality(_at.paper) then perform private.ms_finish(_a, 'submitted'); select * into _at from public.ms_attempts where id = _a; exit; end if;
    insert into public.ms_answers (attempt_id, q_index, question_id, served_at) values (_a, _at.current_index, _at.paper[_at.current_index + 1], _at.served_at) on conflict do nothing;
  end loop;
  if _at.status <> 'in_progress' then
    return json_build_object('status', _at.status, 'score', _at.score, 'total', cardinality(_at.paper), 'total_ms', _at.total_ms, 'attempt_id', _at.id);
  end if;
  if _at.served_at is null then
    update public.ms_attempts set served_at = now() where id = _a returning * into _at;
    insert into public.ms_answers (attempt_id, q_index, question_id, served_at) values (_a, _at.current_index, _at.paper[_at.current_index + 1], _at.served_at) on conflict do nothing;
  end if;
  select * into _q from public.ms_questions where id = _at.paper[_at.current_index + 1];
  _deadline := _at.served_at + make_interval(secs => _e.seconds_per_question);
  return json_build_object('status', 'in_progress', 'attempt_id', _at.id, 'index', _at.current_index, 'total', cardinality(_at.paper),
    'image_url', _q.image_url, 'image_key', _q.image_key, 'num_options', _q.num_options, 'deadline', _deadline, 'server_now', now(),
    'seconds', _e.seconds_per_question, 'strikes', _at.strikes);
end $$;

create or replace function public.ms_start(_edition text, _device text) returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _e public.ms_editions; _r public.ms_registrations; _at public.ms_attempts; _paper uuid[];
begin
  select * into _e from public.ms_editions where code = _edition;
  select * into _r from public.ms_registrations where edition = _edition and user_id = _me and status = 'registered';
  if not found then raise exception 'not registered' using errcode = 'TS403'; end if;
  select * into _at from public.ms_attempts where edition = _edition and user_id = _me;
  if found then
    if _at.status = 'in_progress' and _at.device_id is distinct from _device then
      raise exception 'exam already open on another device' using errcode = 'TS409';
    end if;
    return private.ms_state(_at.id);
  end if;
  if now() < _e.exam_at then raise exception 'exam has not started' using errcode = 'TS423'; end if;
  if now() > _e.exam_at + make_interval(mins => _e.late_start_minutes) then raise exception 'start window closed' using errcode = 'TS423'; end if;
  select array_agg(id) into _paper from (select id from public.ms_questions where edition = _edition and tier = _r.tier order by random() limit _e.questions_per_paper) q;
  if coalesce(cardinality(_paper), 0) = 0 then raise exception 'no questions yet'; end if;
  insert into public.ms_attempts (registration_id, user_id, edition, tier, paper, device_id) values (_r.id, _me, _edition, _r.tier, _paper, _device) returning * into _at;
  return private.ms_state(_at.id);
end $$;

create or replace function public.ms_state(_attempt uuid) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.ms_attempts where id = _attempt and user_id = auth.uid()) then raise exception 'not yours' using errcode = 'TS403'; end if;
  return private.ms_state(_attempt);
end $$;

create or replace function public.ms_answer(_attempt uuid, _index int, _selected text) returns json
language plpgsql security definer set search_path = '' as $$
declare _at public.ms_attempts; _e public.ms_editions; _q public.ms_questions; _ms int;
begin
  select * into _at from public.ms_attempts where id = _attempt and user_id = auth.uid() for update;
  if not found then raise exception 'not yours' using errcode = 'TS403'; end if;
  perform private.ms_state(_attempt);  -- applies any timeouts first
  select * into _at from public.ms_attempts where id = _attempt;
  if _at.status <> 'in_progress' or _at.current_index <> _index then return private.ms_state(_attempt); end if;  -- stale/duplicate tap
  select * into _e from public.ms_editions where code = _at.edition;
  select * into _q from public.ms_questions where id = _at.paper[_index + 1];
  _ms := least(extract(epoch from (now() - _at.served_at)) * 1000, _e.seconds_per_question * 1000)::int;
  update public.ms_answers set answered_at = now(), selected = upper(_selected), is_correct = upper(_selected) = _q.correct_answer, ms = _ms
   where attempt_id = _attempt and q_index = _index;
  if _index + 1 >= cardinality(_at.paper) then
    perform private.ms_finish(_attempt, 'submitted');
  else
    update public.ms_attempts set current_index = _index + 1, served_at = now() where id = _attempt;
    insert into public.ms_answers (attempt_id, q_index, question_id, served_at) values (_attempt, _index + 1, _at.paper[_index + 2], now()) on conflict do nothing;
  end if;
  return private.ms_state(_attempt);
end $$;

-- Tab switch / fullscreen exit / copy attempt. 3rd strike auto-submits; everything is logged for review.
create or replace function public.ms_strike(_attempt uuid, _kind text) returns json
language plpgsql security definer set search_path = '' as $$
declare _at public.ms_attempts;
begin
  update public.ms_attempts set strikes = strikes + case when _kind in ('tab', 'fullscreen') then 1 else 0 end,
         events = events || jsonb_build_array(jsonb_build_object('kind', left(_kind, 30), 'at', now(), 'index', current_index))
   where id = _attempt and user_id = auth.uid() and status = 'in_progress' returning * into _at;
  if found and _at.strikes >= 3 then
    perform private.ms_finish(_attempt, 'auto_submitted');
    update public.ms_attempts set flagged = true, flag_reason = coalesce(flag_reason, '3 strikes') where id = _attempt;
  end if;
  return private.ms_state(_attempt);
end $$;

-- ── Results ─────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_leaderboard(_edition text, _tier text) returns json
language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from public.ms_editions where code = _edition and results_published) and not private.is_admin() then '[]'::json
  else coalesce((select json_agg(x order by x.rank nulls last, x.score desc, x.total_ms) from (
    select a.rank, a.score, cardinality(a.paper) as total, a.total_ms,
           split_part(coalesce(r.full_name, 'TSC'), ' ', 1) || ' ' || left(split_part(coalesce(r.full_name, ''), ' ', 2), 1) as name,
           r.institution_name, (select b.badge from public.ms_badges b where b.user_id = a.user_id and b.edition = a.edition) as badge
    from public.ms_attempts a left join public.ms_registrations r on r.id = a.registration_id
    where a.edition = _edition and a.tier = _tier and a.status in ('submitted', 'auto_submitted') and not a.flagged
    order by a.score desc, a.total_ms limit 100) x), '[]') end
$$;

create or replace function public.admin_ms_publish(_edition text) returns int
language plpgsql security definer set search_path = '' as $$
declare _n int;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  -- Close anything still open, rank by score then time, award badges.
  perform private.ms_finish(id, 'auto_submitted') from public.ms_attempts where edition = _edition and status = 'in_progress';
  with ranked as (
    select id, rank() over (partition by tier order by score desc, total_ms) rk from public.ms_attempts
    where edition = _edition and status in ('submitted', 'auto_submitted') and not flagged)
  update public.ms_attempts a set rank = r.rk from ranked r where a.id = r.id;
  insert into public.ms_badges (user_id, edition, tier, rank, badge)
  select user_id, edition, tier, rank, case rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else 'competitor' end
  from public.ms_attempts where edition = _edition and rank is not null
  on conflict (user_id, edition) do update set rank = excluded.rank, badge = excluded.badge;
  update public.ms_editions set results_published = true, results_published_at = now() where code = _edition;
  get diagnostics _n = row_count;
  perform private.notify(a.user_id, 'mathsprint', 'MathSprint ফলাফল প্রকাশিত 🏆', format('আপনার স্কোর %s/%s — rank আর certificate দেখুন।', a.score, cardinality(a.paper)),
    jsonb_build_object('edition', _edition)) from public.ms_attempts a where a.edition = _edition and a.status <> 'void';
  perform public.log_admin_action('ms_results_published', 'ms_editions', null, jsonb_build_object('edition', _edition));
  return (select count(*) from public.ms_attempts where edition = _edition and rank is not null);
end $$;

-- Certificate data (owner, or anyone with the attempt id for verification).
create or replace function public.ms_certificate(_attempt uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', a.id, 'name', r.full_name, 'institution', r.institution_name, 'class', r.current_class, 'tier', a.tier,
    'edition', e.label, 'exam_at', e.exam_at, 'score', a.score, 'total', cardinality(a.paper), 'rank', a.rank,
    'badge', (select b.badge from public.ms_badges b where b.user_id = a.user_id and b.edition = a.edition), 'tsc_id',
    (select tsc_id from public.student_profiles where user_id = a.user_id))
  from public.ms_attempts a join public.ms_editions e on e.code = a.edition left join public.ms_registrations r on r.id = a.registration_id
  where a.id = _attempt and e.results_published and a.status in ('submitted', 'auto_submitted') and not a.flagged
$$;

-- ── Admin ───────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_ms_save_edition(_p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  insert into public.ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, seconds_per_question, questions_per_paper, prizes, companion_keys, is_published)
  values (_p ->> 'code', _p ->> 'label', (_p ->> 'reg_opens_at')::timestamptz, (_p ->> 'reg_closes_at')::timestamptz, (_p ->> 'exam_at')::timestamptz,
          coalesce((_p ->> 'late_start_minutes')::int, 10), coalesce((_p ->> 'seconds_per_question')::int, 60), coalesce((_p ->> 'questions_per_paper')::int, 10),
          coalesce(_p -> 'prizes', '{}'), coalesce(_p -> 'companion_keys', '{}'), coalesce((_p ->> 'is_published')::boolean, true))
  on conflict (code) do update set label = excluded.label, reg_opens_at = excluded.reg_opens_at, reg_closes_at = excluded.reg_closes_at, exam_at = excluded.exam_at,
    late_start_minutes = excluded.late_start_minutes, seconds_per_question = excluded.seconds_per_question, questions_per_paper = excluded.questions_per_paper,
    prizes = excluded.prizes, companion_keys = case when _p ? 'companion_keys' then excluded.companion_keys else public.ms_editions.companion_keys end,
    is_published = excluded.is_published;
  perform public.log_admin_action('ms_edition_saved', 'ms_editions', null, jsonb_build_object('code', _p ->> 'code'));
end $$;

create or replace function public.admin_ms_add_question(_edition text, _tier text, _key text, _correct text, _num_options int default 4) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  insert into public.ms_questions (edition, tier, image_key, correct_answer, num_options, sort_order)
  values (_edition, _tier, _key, upper(_correct), _num_options, coalesce((select max(sort_order) + 1 from public.ms_questions where edition = _edition and tier = _tier), 0))
  returning id into _id;
  return _id;
end $$;

create or replace function public.admin_ms_delete_question(_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if exists (select 1 from public.ms_answers where question_id = _id) then raise exception 'question already used in an attempt'; end if;
  delete from public.ms_questions where id = _id;
end $$;

create or replace function public.admin_ms_dashboard(_edition text) returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'edition', (select row_to_json(e) from public.ms_editions e where e.code = _edition),
    'registrations', (select coalesce(json_agg(json_build_object('id', r.id, 'tier', r.tier, 'name', r.full_name, 'class', r.current_class, 'institution', r.institution_name,
                         'phone', r.guardian_phone, 'status', r.status, 'created_at', r.created_at, 'tsc_id', (select tsc_id from public.student_profiles s where s.user_id = r.user_id)) order by r.created_at), '[]')
                      from public.ms_registrations r where r.edition = _edition),
    'questions', (select coalesce(json_agg(json_build_object('id', q.id, 'tier', q.tier, 'image_url', q.image_url, 'image_key', q.image_key, 'correct', q.correct_answer,
                     'num_options', q.num_options) order by q.tier, q.sort_order), '[]') from public.ms_questions q where q.edition = _edition),
    'attempts', (select coalesce(json_agg(json_build_object('id', a.id, 'tier', a.tier, 'name', r.full_name, 'status', a.status, 'index', a.current_index, 'total', cardinality(a.paper),
                    'score', a.score, 'total_ms', a.total_ms, 'strikes', a.strikes, 'flagged', a.flagged, 'flag_reason', a.flag_reason, 'rank', a.rank, 'events', a.events,
                    'started_at', a.started_at) order by a.tier, a.score desc, a.total_ms), '[]')
                 from public.ms_attempts a left join public.ms_registrations r on r.id = a.registration_id where a.edition = _edition)
  ) end
$$;

create or replace function public.admin_ms_flag(_attempt uuid, _flag boolean, _reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.ms_attempts set flagged = _flag, flag_reason = case when _flag then _reason end where id = _attempt;
  perform public.log_admin_action('ms_flag', 'ms_attempts', _attempt, jsonb_build_object('flag', _flag, 'reason', _reason));
end $$;

-- Admin "rescue": lets a candidate continue on a new device (e.g. phone died).
create or replace function public.admin_ms_reset_device(_attempt uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.ms_attempts set device_id = null where id = _attempt;
end $$;

create or replace function public.ms_claim_device(_attempt uuid, _device text) returns void
language sql security definer set search_path = '' as $$
  update public.ms_attempts set device_id = _device where id = _attempt and user_id = auth.uid() and device_id is null;
$$;

-- Files: questions are visible only to their candidate while being served (and to admins); companions to registered students.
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
                   where r.user_id = _me and r.status = 'registered' and e.companion_keys ->> r.tier = _key);
  end if;
  if exists (select 1 from public.media_files where key = _key and owner_id = _me) then return true; end if;
  if position(_me::text in _key) > 0 then return true; end if;
  return false;
end $$;

-- ── Carry over 1.0 / 2.0 and seed 3.0 ───────────────────────────────────────────────────────────────────────
insert into public.ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, results_published, results_published_at, created_at)
select edition, label, starts_at, ends_at, exam_start_at, 0, coalesce(results_published, false), results_published_at, created_at from legacy.mathsprint_editions
on conflict (code) do nothing;

insert into public.ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, seconds_per_question, questions_per_paper)
values ('3.0', 'MathSprint 3.0', '2027-03-01 00:00:00+06', '2027-04-10 23:59:59+06', '2027-04-17 10:00:00+06', 10, 60, 10)
on conflict (code) do nothing;

insert into public.ms_registrations (id, edition, user_id, tier, full_name, current_class, institution_name, guardian_phone, status, created_at)
select r.id, r.edition, r.user_id, r.tier, coalesce(nullif(trim(r.full_name), ''), 'TSC Student'), r.current_class, r.institution_name,
       nullif(regexp_replace(coalesce(r.guardian_phone, ''), '[^0-9]', '', 'g'), ''), 'registered', r.created_at
from legacy.mathsprint_registrations r
where exists (select 1 from auth.users where id = r.user_id) and r.tier in ('junior', 'mid', 'senior')
on conflict do nothing;

insert into public.ms_questions (id, edition, tier, image_url, correct_answer, num_options, sort_order, created_at)
select q.id, q.edition, q.tier, 'https://media.tscmmh.bd/' || regexp_replace(q.image_url, '^.*/storage/v1/object/public/', ''),
       upper(q.correct_answer), coalesce(q.num_options, 4), coalesce(q.question_order, 0), q.created_at
from legacy.mathsprint_questions q where upper(q.correct_answer) ~ '^[A-E]$'
on conflict (id) do nothing;

insert into public.ms_attempts (id, registration_id, user_id, edition, tier, paper, current_index, status, flagged, flag_reason, score, total_ms, strikes, events, started_at, finished_at)
select a.id, case when exists (select 1 from public.ms_registrations x where x.id = a.registration_id) then a.registration_id end,
       a.user_id, a.edition, a.tier,
       coalesce((select array_agg(x.question_id order by x.answered_at) from legacy.mathsprint_answers x where x.attempt_id = a.id), '{}'),
       coalesce(a.total_questions, 0),
       case a.status when 'in_progress' then 'void' when 'auto_submitted' then 'auto_submitted' else 'submitted' end,
       coalesce(a.flagged, false), a.flag_reason, coalesce(a.valid_score, a.score, 0), coalesce(a.total_time_seconds, 0) * 1000,
       coalesce(a.tab_switch_count, 0), coalesce(a.fraud_events, '[]'), a.started_at, a.submitted_at
from legacy.mathsprint_attempts a where exists (select 1 from auth.users where id = a.user_id)
on conflict do nothing;

insert into public.ms_badges (user_id, edition, tier, rank, badge, awarded_at)
select distinct on (b.user_id, b.edition) b.user_id, b.edition, b.tier, b.rank, b.badge_type, b.awarded_at
from legacy.mathsprint_badges b
where exists (select 1 from auth.users where id = b.user_id) and b.badge_type in ('gold', 'silver', 'bronze', 'cracker', 'competitor')
order by b.user_id, b.edition, b.rank nulls last
on conflict do nothing;

update public.ms_attempts a set rank = b.rank from public.ms_badges b where b.user_id = a.user_id and b.edition = a.edition and a.rank is null;

-- ── Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function private.after_ms_payment(), private.ms_finish(uuid, text), private.ms_state(uuid) from public, anon, authenticated;
revoke all on function public.ms_register(text, jsonb, uuid), public.ms_renew_payment(uuid), public.ms_start(text, text), public.ms_state(uuid),
  public.ms_answer(uuid, int, text), public.ms_strike(uuid, text), public.admin_ms_publish(text), public.admin_ms_save_edition(jsonb),
  public.admin_ms_add_question(text, text, text, text, int), public.admin_ms_delete_question(uuid), public.admin_ms_dashboard(text),
  public.admin_ms_flag(uuid, boolean, text), public.admin_ms_reset_device(uuid), public.ms_claim_device(uuid, text) from public, anon;
grant execute on function public.ms_register(text, jsonb, uuid), public.ms_renew_payment(uuid), public.ms_start(text, text), public.ms_state(uuid),
  public.ms_answer(uuid, int, text), public.ms_strike(uuid, text), public.admin_ms_publish(text), public.admin_ms_save_edition(jsonb),
  public.admin_ms_add_question(text, text, text, text, int), public.admin_ms_delete_question(uuid), public.admin_ms_dashboard(text),
  public.admin_ms_flag(uuid, boolean, text), public.admin_ms_reset_device(uuid), public.ms_claim_device(uuid, text) to authenticated;
revoke all on function public.ms_overview(), public.ms_leaderboard(text, text), public.ms_certificate(uuid) from public;
grant execute on function public.ms_overview(), public.ms_leaderboard(text, text), public.ms_certificate(uuid) to anon, authenticated;
