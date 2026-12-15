-- Admin panel backend (KPIs, users, prices/settings, broadcast, vouchers, audit), messages (admin ↔ user),
-- support requests (1-click support, contact form, জ্ঞান পিপাসা), notice board, profile views,
-- payment history and the dashboard "next step" summary. Old-site rows are carried over.

-- ── Messages ────────────────────────────────────────────────────────────────────────────────────────────────
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,   -- the member side of the thread
  from_admin boolean not null,
  sender_id uuid references auth.users (id) on delete set null,
  subject text check (char_length(subject) <= 160),
  body text not null check (char_length(body) between 1 and 5000),
  read_at timestamptz,                                                   -- read by the recipient
  created_at timestamptz not null default now()
);
create index messages_user_idx on public.messages (user_id, created_at desc);
create index messages_unread_admin_idx on public.messages (created_at) where not from_admin and read_at is null;
alter table public.messages enable row level security;
create policy own_or_admin on public.messages for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
alter publication supabase_realtime add table public.messages;

create or replace function public.send_message(_body text, _subject text default null, _to uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _id uuid; _admin boolean := private.is_admin();
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  if char_length(trim(coalesce(_body, ''))) = 0 then raise exception 'empty'; end if;
  if _admin and _to is not null then
    insert into public.messages (user_id, from_admin, sender_id, subject, body) values (_to, true, _me, nullif(trim(_subject), ''), trim(_body)) returning id into _id;
    perform private.notify(_to, 'message', coalesce(nullif(trim(_subject), ''), 'TSC Admin-এর বার্তা'), left(trim(_body), 140), jsonb_build_object('message_id', _id));
  else
    if (select count(*) from public.messages where sender_id = _me and created_at > now() - interval '1 hour') >= 20 then
      raise exception 'slow down' using errcode = 'TS429';
    end if;
    insert into public.messages (user_id, from_admin, sender_id, subject, body) values (_me, false, _me, nullif(trim(_subject), ''), trim(_body)) returning id into _id;
  end if;
  return _id;
end $$;

create or replace function public.my_messages() returns json
language plpgsql security definer set search_path = '' as $$
begin
  update public.messages set read_at = now() where user_id = auth.uid() and from_admin and read_at is null;
  return (select coalesce(json_agg(m order by m.created_at), '[]') from (
    select id, from_admin, subject, body, created_at, read_at from public.messages where user_id = auth.uid() order by created_at desc limit 200
  ) m);
end $$;

create or replace function public.admin_message_threads() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else coalesce((select json_agg(x order by x.last_at desc) from (
    select m.user_id, max(m.created_at) as last_at, count(*) filter (where not m.from_admin and m.read_at is null) as unread,
           (array_agg(m.body order by m.created_at desc))[1] as last_body, private.person_card(m.user_id) as person
    from public.messages m group by m.user_id order by max(m.created_at) desc limit 300
  ) x), '[]') end
$$;

create or replace function public.admin_thread(_user uuid) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.messages set read_at = now() where user_id = _user and not from_admin and read_at is null;
  return (select coalesce(json_agg(m order by m.created_at), '[]') from (
    select id, from_admin, subject, body, created_at, read_at from public.messages where user_id = _user order by created_at desc limit 300) m);
end $$;

insert into public.messages (id, user_id, from_admin, sender_id, subject, body, read_at, created_at)
select m.id,
       case when ra.is_admin then m.receiver_id else m.sender_id end,
       ra.is_admin, m.sender_id, left(m.subject, 160), left(coalesce(nullif(m.message, ''), '—'), 5000),
       case when m.is_read::text = 'true' then m.created_at end, m.created_at
from legacy.admin_messages m
cross join lateral (select exists (select 1 from public.user_roles r where r.user_id = m.sender_id and r.role in ('admin', 'super_admin')) as is_admin) ra
where exists (select 1 from auth.users where id = m.sender_id) and exists (select 1 from auth.users where id = m.receiver_id)
on conflict (id) do nothing;

-- ── Support requests: 1-click callback, contact form, জ্ঞান পিপাসা (custom note request) ───────────────────
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('callback', 'contact', 'knowledge')),
  user_id uuid references auth.users (id) on delete set null,
  name text, email text, phone text, tsc_id text, role text,
  subject text,
  message text check (char_length(message) <= 3000),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved', 'declined')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_requests_status_idx on public.support_requests (status, created_at desc);
alter table public.support_requests enable row level security;
create policy own_or_admin on public.support_requests for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());

create or replace function public.submit_support_request(_kind text, _p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _id uuid; _email text := lower(trim(_p ->> 'email')); _phone text := regexp_replace(coalesce(_p ->> 'phone', ''), '[^0-9]', '', 'g');
begin
  if _kind not in ('callback', 'contact', 'knowledge') then raise exception 'bad kind'; end if;
  if _me is null and coalesce(_email, '') = '' and _phone = '' then raise exception 'email or phone required' using errcode = 'TS422'; end if;
  if (select count(*) from public.support_requests where created_at > now() - interval '1 hour'
        and ((_me is not null and user_id = _me) or (_email <> '' and email = _email) or (_phone <> '' and phone = _phone))) >= 5 then
    raise exception 'too many requests' using errcode = 'TS429';
  end if;
  insert into public.support_requests (kind, user_id, name, email, phone, tsc_id, role, subject, message, details)
  values (_kind, _me, left(trim(_p ->> 'name'), 120), nullif(_email, ''), nullif(_phone, ''),
          (select coalesce((select tsc_id from public.student_profiles where user_id = _me), (select tsc_id from public.teacher_profiles where user_id = _me))),
          left(_p ->> 'role', 30), left(trim(_p ->> 'subject'), 200), left(trim(_p ->> 'message'), 3000), coalesce(_p -> 'details', '{}'::jsonb))
  returning id into _id;
  perform private.notify(r.user_id, 'support', 'নতুন support request', coalesce(left(trim(_p ->> 'subject'), 80), _kind), jsonb_build_object('support_id', _id))
  from public.user_roles r where r.role = 'super_admin';
  return _id;
end $$;

create or replace function public.admin_list_support(_status text default 'open', _kind text default null) returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else coalesce((select json_agg(x order by x.created_at desc) from (
    select s.* from public.support_requests s
    where ((_status = 'open' and s.status in ('new', 'in_progress')) or _status = 'all' or s.status = _status) and (_kind is null or s.kind = _kind)
    limit 300) x), '[]') end
$$;

create or replace function public.admin_update_support(_id uuid, _status text, _note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.support_requests set status = _status, admin_note = coalesce(_note, admin_note), updated_at = now() where id = _id;
  perform public.log_admin_action('support_updated', 'support_requests', _id, jsonb_build_object('status', _status));
end $$;

insert into public.support_requests (id, kind, user_id, name, email, phone, tsc_id, role, subject, message, details, status, admin_note, created_at, updated_at)
select q.id, 'callback', case when exists (select 1 from auth.users where id = q.user_id) then q.user_id end, q.full_name, q.email, q.phone, q.tsc_id,
       coalesce(q.role, q.requester_type), 'Old site: 1-click support', q.notes_others,
       jsonb_build_object('services', q.selected_services, 'answers', q.answers),
       case when q.status in ('resolved', 'done', 'closed') then 'resolved' when q.status in ('contacted', 'in_progress') then 'in_progress' else 'new' end,
       q.admin_notes, q.created_at, coalesce(q.updated_at, q.created_at)
from legacy.admin_quick_requests q on conflict (id) do nothing;

insert into public.support_requests (id, kind, name, email, phone, tsc_id, subject, message, status, created_at)
select c.id, 'contact', c.full_name, c.email, c.phone, c.tsc_id, c.subject, c.message,
       case when c.status in ('resolved', 'replied', 'closed') then 'resolved' else 'new' end, c.created_at
from legacy.contact_submissions c on conflict (id) do nothing;

insert into public.support_requests (id, kind, user_id, name, email, phone, tsc_id, role, subject, message, details, status, admin_note, created_at, updated_at)
select k.id, 'knowledge', case when exists (select 1 from auth.users where id = k.user_id) then k.user_id end, k.requester_name, k.email, k.phone, k.tsc_id,
       k.requester_role, concat_ws(' — ', k.subject, k.topic), k.details,
       jsonb_build_object('education_level', k.education_level, 'content_types', k.content_types, 'deadline', k.deadline, 'exam_context', k.exam_context, 'length', k.length_preference),
       case when k.status in ('fulfilled', 'resolved', 'done') then 'resolved' when k.status = 'declined' then 'declined' when k.status = 'pending' then 'new' else 'in_progress' end,
       concat_ws(' | ', k.admin_internal_notes, k.decline_reason), k.created_at, coalesce(k.updated_at, k.created_at)
from legacy.knowledge_requests k on conflict (id) do nothing;

-- ── Notice board ────────────────────────────────────────────────────────────────────────────────────────────
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 160),
  body text not null check (char_length(body) <= 4000),
  audience text not null default 'all' check (audience in ('all', 'students', 'teachers')),
  pinned boolean not null default false,
  link text,
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.notices enable row level security;
create policy read_live on public.notices for select to anon, authenticated using (published_at <= now() and (expires_at is null or expires_at > now()) or private.is_admin());

create or replace function public.admin_save_notice(_p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _id uuid := nullif(_p ->> 'id', '')::uuid;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if _id is null then
    insert into public.notices (title, body, audience, pinned, link, expires_at, created_by)
    values (_p ->> 'title', _p ->> 'body', coalesce(_p ->> 'audience', 'all'), coalesce((_p ->> 'pinned')::boolean, false), nullif(_p ->> 'link', ''),
            nullif(_p ->> 'expires_at', '')::timestamptz, auth.uid()) returning id into _id;
  else
    update public.notices set title = _p ->> 'title', body = _p ->> 'body', audience = coalesce(_p ->> 'audience', 'all'),
           pinned = coalesce((_p ->> 'pinned')::boolean, false), link = nullif(_p ->> 'link', ''), expires_at = nullif(_p ->> 'expires_at', '')::timestamptz
     where id = _id;
  end if;
  perform public.log_admin_action('notice_saved', 'notices', _id, '{}'::jsonb);
  return _id;
end $$;

create or replace function public.admin_delete_notice(_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.notices set expires_at = now() where id = _id;  -- archived, never hard-deleted
end $$;

-- ── Profile views ───────────────────────────────────────────────────────────────────────────────────────────
create table public.profile_views (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references auth.users (id) on delete cascade,
  viewer_id uuid references auth.users (id) on delete set null,
  source text,
  viewed_at timestamptz not null default now()
);
create index profile_views_teacher_idx on public.profile_views (teacher_id, viewed_at desc);
alter table public.profile_views enable row level security;

create or replace function public.log_profile_view(_tsc_id text, _source text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _t uuid;
begin
  select user_id into _t from public.teacher_profiles where upper(tsc_id) = upper(_tsc_id);
  if _t is null or _t = auth.uid() then return; end if;
  if auth.uid() is not null and exists (select 1 from public.profile_views where teacher_id = _t and viewer_id = auth.uid() and viewed_at > now() - interval '6 hours') then return; end if;
  insert into public.profile_views (teacher_id, viewer_id, source) values (_t, auth.uid(), left(_source, 40));
end $$;

insert into public.profile_views (teacher_id, viewer_id, source, viewed_at)
select tp.user_id, case when exists (select 1 from auth.users where id = v.viewer_id) then v.viewer_id end, v.source, v.viewed_at
from legacy.profile_view_logs v join public.teacher_profiles tp on tp.id = v.teacher_id;

-- ── Member: payments history + dashboard summary ────────────────────────────────────────────────────────────
create or replace function public.my_payments() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'payments', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (
       select p.id, p.service_code, s.name_bn, s.name_en, p.list_price_bdt, p.discount_bdt, p.amount_bdt, p.reference_code, p.status,
              p.trx_id, p.sender_number, p.created_at, p.reviewed_at
       from public.payment_requests p join public.service_prices s on s.code = p.service_code where p.user_id = auth.uid()) x),
    'legacy', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (
       select l.transaction_type, l.amount_connects, l.amount_bdt, l.payment_status, l.created_at
       from legacy.payments l where l.user_id = auth.uid()) x)
  )
$$;

create or replace function public.my_dashboard() returns json
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id)
  select json_build_object(
    'student', (select row_to_json(s) from (select tsc_id, profile_completion_percentage as completion, current_class, district,
                 (select count(*) from public.tuition_posts p where p.author_id = me.id and p.status = 'open') as open_posts,
                 (select coalesce(sum(p.hand_raise_count), 0) from public.tuition_posts p where p.author_id = me.id and p.status = 'open') as hand_raises
               from public.student_profiles where user_id = me.id) s),
    'teacher', (select row_to_json(t) from (select tsc_id, verification_status, profile_completion_percentage as completion, average_rating, total_reviews,
                 (select count(*) from public.verification_documents d where d.user_id = me.id) as documents,
                 (select count(*) from public.profile_views v where v.teacher_id = me.id and v.viewed_at > now() - interval '30 days') as views_30d,
                 (select count(*) from public.profile_views v where v.teacher_id = me.id) as views_total,
                 exists (select 1 from public.profile_boosts b where b.teacher_id = me.id and b.status = 'active' and b.ends_at > now()) as boosted
               from public.teacher_profiles where user_id = me.id) t),
    'pending_payments', (select count(*) from public.payment_requests p where p.user_id = me.id and p.status = 'pending' and p.trx_id is null and p.amount_bdt > 0),
    'incoming_requests', (select count(*) from public.contact_unlocks u where u.target_id = me.id and u.status = 'pending_teacher'),
    'trials_requested', (select count(*) from public.trial_bookings b where b.teacher_id = me.id and b.status = 'requested'),
    'trials_upcoming', (select count(*) from public.trial_bookings b where (b.teacher_id = me.id or b.student_id = me.id) and b.status = 'accepted'),
    'trials_to_confirm', (select count(*) from public.trial_bookings b where b.status = 'awaiting_confirmation'
                           and ((b.student_id = me.id and b.student_says is null) or (b.teacher_id = me.id and b.teacher_says is null))),
    'to_review', (select count(*) from public.trial_bookings b where b.student_id = me.id and b.status = 'completed'
                   and not exists (select 1 from public.reviews r where r.reviewer_id = me.id and r.teacher_id = b.teacher_id)),
    'unlocks_accepted', (select count(*) from public.contact_unlocks u where u.requester_id = me.id and u.status = 'accepted'),
    'matches_open', (select count(*) from public.smart_match_requests m where m.requester_id = me.id and m.status in ('searching', 'proposed', 'replacement_requested')),
    'unread_messages', (select count(*) from public.messages m where m.user_id = me.id and m.from_admin and m.read_at is null),
    'notices', (select coalesce(json_agg(n order by n.pinned desc, n.published_at desc), '[]') from (
        select id, title, body, link, pinned, published_at from public.notices
        where published_at <= now() and (expires_at is null or expires_at > now())
          and (audience = 'all' or (audience = 'teachers' and private.has_role(me.id, 'teacher')) or (audience = 'students' and private.has_role(me.id, 'student')))
        order by pinned desc, published_at desc limit 5) n)
  ) from me
$$;

-- ── Admin: KPIs, users ──────────────────────────────────────────────────────────────────────────────────────
create table public.admin_user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  admin_id uuid references auth.users (id) on delete set null,
  note text not null check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);
alter table public.admin_user_notes enable row level security;
create policy admin_only on public.admin_user_notes for select to authenticated using (private.is_admin());

create or replace function public.admin_kpis() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'users', (select count(*) from auth.users),
    'teachers', (select count(*) from public.teacher_profiles),
    'students', (select count(*) from public.student_profiles),
    'verified_teachers', (select count(*) from public.teacher_profiles where verification_status in ('verified', 'active')),
    'pending_verification', (select count(*) from public.teacher_profiles where verification_status in ('pending', 'under_review')),
    'under_review', (select count(*) from public.teacher_profiles where verification_status = 'under_review'),
    'signups_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'active_30d', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'payments_to_review', (select count(*) from public.payment_requests where status = 'pending' and (trx_id is not null or amount_bdt = 0)),
    'refunds_due', (select count(*) from public.payment_requests where status = 'refund_due'),
    'revenue_total', (select coalesce(sum(amount_bdt), 0) from public.payment_requests where status = 'approved'),
    'revenue_month', (select coalesce(sum(amount_bdt), 0) from public.payment_requests where status = 'approved' and reviewed_at >= date_trunc('month', now())),
    'matches_open', (select count(*) from public.smart_match_requests where status in ('searching', 'replacement_requested')),
    'posts_review', (select count(*) from public.tuition_posts where status = 'pending_review'),
    'reviews_pending', (select count(*) from public.reviews where status = 'pending'),
    'media_pending', (select count(*) from public.teacher_media where status = 'pending'),
    'changes_pending', (select count(*) from public.profile_change_requests where status = 'pending'),
    'trials_disputed', (select count(*) from public.trial_bookings where status = 'disputed'),
    'support_open', (select count(*) from public.support_requests where status in ('new', 'in_progress')),
    'messages_unread', (select count(*) from public.messages where not from_admin and read_at is null),
    'signups_by_day', (select coalesce(json_agg(json_build_object('day', d, 'n', n) order by d), '[]') from (
        select (created_at at time zone 'Asia/Dhaka')::date d, count(*) n from auth.users where created_at > now() - interval '30 days' group by 1) s),
    'revenue_by_service', (select coalesce(json_agg(json_build_object('service', service_code, 'bdt', bdt)), '[]') from (
        select service_code, sum(amount_bdt) bdt from public.payment_requests where status = 'approved' group by 1) r)
  ) end
$$;

create or replace function public.admin_search_users(_q text default null, _role text default null, _status text default null, _limit int default 50, _offset int default 0) returns json
language sql stable security definer set search_path = '' as $$
  with f as (
    select u.id, u.email, u.created_at, u.last_sign_in_at, u.banned_until, up.phone_number, up.user_status, up.suspension_reason, up.suspended_until,
           coalesce(t.full_name, s.full_name) as full_name, coalesce(t.tsc_id, s.tsc_id) as tsc_id, coalesce(t.profile_photo_url, s.profile_photo_url) as photo_url,
           t.verification_status, (select array_agg(r.role::text order by r.role) from public.user_roles r where r.user_id = u.id) as roles
    from auth.users u
    left join public.user_profiles up on up.user_id = u.id
    left join public.teacher_profiles t on t.user_id = u.id
    left join public.student_profiles s on s.user_id = u.id
    where (_q is null or _q = '' or concat_ws(' ', u.email, up.phone_number, t.full_name, s.full_name, t.tsc_id, s.tsc_id) ilike '%' || _q || '%')
      and (_role is null or exists (select 1 from public.user_roles r where r.user_id = u.id and r.role::text = _role))
      and (_status is null or up.user_status::text = _status)
  )
  select case when not private.is_admin() then null else json_build_object(
    'total', (select count(*) from f),
    'items', coalesce((select json_agg(x) from (select * from f order by created_at desc limit least(_limit, 200) offset _offset) x), '[]')) end
$$;

create or replace function public.admin_user_detail(_user uuid) returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'auth', (select json_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at, 'banned_until', u.banned_until,
                                      'email_confirmed_at', u.email_confirmed_at) from auth.users u where u.id = _user),
    'account', (select row_to_json(x) from public.user_profiles x where x.user_id = _user),
    'roles', (select coalesce(array_agg(role::text), '{}') from public.user_roles where user_id = _user),
    'student', (select row_to_json(x) from public.student_profiles x where x.user_id = _user),
    'student_private', (select row_to_json(x) from public.student_private x where x.user_id = _user),
    'teacher', (select row_to_json(x) from public.teacher_profiles x where x.user_id = _user),
    'teacher_private', (select row_to_json(x) from public.teacher_private x where x.user_id = _user),
    'documents', (select coalesce(json_agg(d order by d.created_at desc), '[]') from public.verification_documents d where d.user_id = _user),
    'payments', (select coalesce(json_agg(p order by p.created_at desc), '[]') from public.payment_requests p where p.user_id = _user),
    'vouchers', (select coalesce(json_agg(v), '[]') from public.vouchers v where v.user_id = _user),
    'notes', (select coalesce(json_agg(json_build_object('id', n.id, 'note', n.note, 'created_at', n.created_at, 'admin', private.person_card(n.admin_id)) order by n.created_at desc), '[]')
              from public.admin_user_notes n where n.user_id = _user),
    'counts', json_build_object(
      'unlocks', (select count(*) from public.contact_unlocks where requester_id = _user or target_id = _user),
      'trials', (select count(*) from public.trial_bookings where student_id = _user or teacher_id = _user),
      'posts', (select count(*) from public.tuition_posts where author_id = _user),
      'messages', (select count(*) from public.messages where user_id = _user))
  ) end
$$;

-- Suspend (optionally until a date), reactivate or soft-delete. Suspension also blocks sign-in.
create or replace function public.admin_set_user_status(_user uuid, _status text, _reason text default null, _until timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if private.has_role(_user, 'super_admin') and _status <> 'active' then raise exception 'cannot suspend a super admin'; end if;
  update public.user_profiles set user_status = _status::public.user_status,
         suspension_reason = case when _status = 'active' then null else _reason end,
         suspended_at = case when _status = 'active' then null else now() end,
         suspended_until = case when _status = 'suspended' then _until end, updated_at = now()
   where user_id = _user;
  update auth.users set banned_until = case when _status = 'active' then null when _until is not null then _until else 'infinity'::timestamptz end where id = _user;
  perform public.log_admin_action('user_status', 'user_profiles', _user, jsonb_build_object('status', _status, 'reason', _reason, 'until', _until));
end $$;

create or replace function private.auto_unsuspend() returns int
language plpgsql security definer set search_path = '' as $$
declare _n int;
begin
  with x as (update public.user_profiles set user_status = 'active', suspended_at = null, suspended_until = null, suspension_reason = null
             where user_status = 'suspended' and suspended_until is not null and suspended_until < now() returning user_id)
  update auth.users u set banned_until = null from x where u.id = x.user_id;
  get diagnostics _n = row_count;
  return _n;
end $$;
select cron.schedule('auto-unsuspend', '13 * * * *', $$select private.auto_unsuspend()$$);

create or replace function public.admin_set_role(_user uuid, _role text, _grant boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if _role in ('admin', 'super_admin') and not private.has_role(auth.uid(), 'super_admin') then raise exception 'super admin only'; end if;
  if _grant then
    insert into public.user_roles (user_id, role) values (_user, _role::public.app_role) on conflict do nothing;
  else
    if _role = 'super_admin' and _user = auth.uid() then raise exception 'cannot remove your own super admin'; end if;
    delete from public.user_roles where user_id = _user and role = _role::public.app_role;
  end if;
  perform public.log_admin_action('role_' || case when _grant then 'granted' else 'removed' end, 'user_roles', _user, jsonb_build_object('role', _role));
end $$;

create or replace function public.admin_add_user_note(_user uuid, _note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  insert into public.admin_user_notes (user_id, admin_id, note) values (_user, auth.uid(), left(trim(_note), 2000));
end $$;

create or replace function public.admin_grant_voucher(_user uuid, _amount int, _reason text default 'admin_gift') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if _amount <= 0 or _amount > 5000 then raise exception 'bad amount'; end if;
  insert into public.vouchers (user_id, amount_bdt, reason) values (_user, _amount, coalesce(nullif(_reason, ''), 'admin_gift'));
  perform private.notify(_user, 'gift', format('আপনার জন্য ৳%s ছাড় 🎁', _amount), 'পরের যেকোনো service-এ এটা নিজে থেকেই কাজে লাগবে।', '{}'::jsonb);
  perform public.log_admin_action('voucher_granted', 'vouchers', _user, jsonb_build_object('amount', _amount, 'reason', _reason));
end $$;

-- ── Admin: prices, settings, broadcast, audit ───────────────────────────────────────────────────────────────
create or replace function public.admin_update_price(_code text, _price int, _active boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  if _price < 0 or _price > 100000 then raise exception 'bad price'; end if;
  update public.service_prices set price_bdt = _price, is_active = _active, updated_at = now() where code = _code;
  perform public.log_admin_action('price_updated', 'service_prices', null, jsonb_build_object('code', _code, 'price', _price, 'active', _active));
end $$;

create or replace function public.admin_set_setting(_key text, _value jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role(auth.uid(), 'super_admin') then raise exception 'super admin only'; end if;
  update public.platform_settings set value = _value, updated_by = auth.uid(), updated_at = now() where key = _key;
  if not found then raise exception 'unknown setting'; end if;
  perform public.log_admin_action('setting_updated', 'platform_settings', null, jsonb_build_object('key', _key, 'value', _value));
end $$;

create table public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  audience text not null,
  title text not null,
  body text not null,
  link text,
  recipients int not null default 0,
  sent_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.broadcasts enable row level security;
create policy admin_only on public.broadcasts for select to authenticated using (private.is_admin());

-- Audience: all | students | teachers | verified_teachers | unverified_teachers | district:<name>
create or replace function public.admin_broadcast(_audience text, _title text, _body text, _link text default null, _dry_run boolean default false) returns int
language plpgsql security definer set search_path = '' as $$
declare _ids uuid[]; _b uuid;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  select coalesce(array_agg(distinct u.id), '{}') into _ids from auth.users u
  join public.user_profiles up on up.user_id = u.id and up.user_status = 'active'
  where case
    when _audience = 'all' then true
    when _audience = 'students' then private.has_role(u.id, 'student')
    when _audience = 'teachers' then private.has_role(u.id, 'teacher')
    when _audience = 'verified_teachers' then exists (select 1 from public.teacher_profiles t where t.user_id = u.id and t.verification_status in ('verified', 'active'))
    when _audience = 'unverified_teachers' then exists (select 1 from public.teacher_profiles t where t.user_id = u.id and t.verification_status in ('pending', 'under_review', 'rejected'))
    when _audience like 'district:%' then exists (select 1 from public.teacher_profiles t where t.user_id = u.id and t.district = substr(_audience, 10))
                                          or exists (select 1 from public.student_profiles s where s.user_id = u.id and s.district = substr(_audience, 10))
    else false end;
  if _dry_run then return cardinality(_ids); end if;
  -- Same title to the same audience within 10 minutes is treated as an accidental double send.
  if exists (select 1 from public.broadcasts where title = _title and audience = _audience and created_at > now() - interval '10 minutes') then
    raise exception 'already sent' using errcode = 'TS409';
  end if;
  insert into public.broadcasts (audience, title, body, link, recipients, sent_by) values (_audience, _title, _body, _link, cardinality(_ids), auth.uid()) returning id into _b;
  insert into public.notifications (user_id, type, title, message, metadata)
  select x, 'broadcast', _title, _body, jsonb_build_object('broadcast_id', _b, 'link', _link) from unnest(_ids) x;
  perform public.log_admin_action('broadcast', 'broadcasts', _b, jsonb_build_object('audience', _audience, 'recipients', cardinality(_ids)));
  return cardinality(_ids);
end $$;

create or replace function public.admin_audit_log(_q text default null, _limit int default 100, _offset int default 0) returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else coalesce((select json_agg(x) from (
    select a.id, a.action_type, a.target_table, a.target_id, a.action_details, a.created_at, private.person_card(a.admin_user_id) as admin,
           (select email from auth.users where id = a.admin_user_id) as admin_email
    from public.admin_audit_log a
    where _q is null or _q = '' or concat_ws(' ', a.action_type, a.target_table, a.action_details::text) ilike '%' || _q || '%'
    order by a.created_at desc limit least(_limit, 500) offset _offset) x), '[]') end
$$;

-- ── Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function private.auto_unsuspend() from public, anon, authenticated;
revoke all on function public.send_message(text, text, uuid), public.my_messages(), public.admin_message_threads(), public.admin_thread(uuid),
  public.admin_list_support(text, text), public.admin_update_support(uuid, text, text), public.admin_save_notice(jsonb), public.admin_delete_notice(uuid),
  public.my_payments(), public.my_dashboard(), public.admin_kpis(), public.admin_search_users(text, text, text, int, int), public.admin_user_detail(uuid),
  public.admin_set_user_status(uuid, text, text, timestamptz), public.admin_set_role(uuid, text, boolean), public.admin_add_user_note(uuid, text),
  public.admin_grant_voucher(uuid, int, text), public.admin_update_price(text, int, boolean), public.admin_set_setting(text, jsonb),
  public.admin_broadcast(text, text, text, text, boolean), public.admin_audit_log(text, int, int) from public, anon;
grant execute on function public.send_message(text, text, uuid), public.my_messages(), public.admin_message_threads(), public.admin_thread(uuid),
  public.admin_list_support(text, text), public.admin_update_support(uuid, text, text), public.admin_save_notice(jsonb), public.admin_delete_notice(uuid),
  public.my_payments(), public.my_dashboard(), public.admin_kpis(), public.admin_search_users(text, text, text, int, int), public.admin_user_detail(uuid),
  public.admin_set_user_status(uuid, text, text, timestamptz), public.admin_set_role(uuid, text, boolean), public.admin_add_user_note(uuid, text),
  public.admin_grant_voucher(uuid, int, text), public.admin_update_price(text, int, boolean), public.admin_set_setting(text, jsonb),
  public.admin_broadcast(text, text, text, text, boolean), public.admin_audit_log(text, int, int) to authenticated;
revoke all on function public.submit_support_request(text, jsonb), public.log_profile_view(text, text) from public;
grant execute on function public.submit_support_request(text, jsonb), public.log_profile_view(text, text) to anon, authenticated;
