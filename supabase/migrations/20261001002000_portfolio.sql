-- Premium Portfolio (৳1,000 founders → ৳1,500 / year): a teacher's own branded page at /p/:slug with
-- courses, FAQs, results, video, lead form and view analytics.

create table public.portfolio_faqs (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  question text not null check (char_length(question) <= 200),
  answer text not null check (char_length(answer) <= 1500),
  sort_order int not null default 0
);
alter table public.portfolio_faqs enable row level security;
create policy read_all on public.portfolio_faqs for select to anon, authenticated using (true);

create table public.portfolio_courses (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 160),
  level text,
  description text check (char_length(description) <= 1500),
  fee_text text,
  sort_order int not null default 0
);
alter table public.portfolio_courses enable row level security;
create policy read_all on public.portfolio_courses for select to anon, authenticated using (true);

create table public.portfolio_leads (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  phone text not null,
  class_level text,
  message text check (char_length(message) <= 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.portfolio_leads enable row level security;
create policy own_or_admin on public.portfolio_leads for select to authenticated using (teacher_id = (select auth.uid()) or private.is_admin());

create table public.portfolio_purchases (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  plan text not null check (plan in ('portfolio_founders', 'portfolio_year')),
  payment_request_id uuid references public.payment_requests (id),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'active', 'cancelled')),
  created_at timestamptz not null default now()
);
alter table public.portfolio_purchases enable row level security;
create policy own_or_admin on public.portfolio_purchases for select to authenticated using (teacher_id = (select auth.uid()) or private.is_admin());

-- Founders price while founder slots remain (settings.portfolio.founders_slots).
create or replace function public.portfolio_offer() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'founders_left', greatest(0, coalesce((select (value ->> 'founders_slots')::int from public.platform_settings where key = 'portfolio'), 50)
                     - (select count(*) from public.portfolio_purchases where plan = 'portfolio_founders' and status = 'active')),
    'founders_active', coalesce((select (value ->> 'founders_active')::boolean from public.platform_settings where key = 'portfolio'), true),
    'prices', (select json_object_agg(code, price_bdt) from public.service_prices where code like 'portfolio_%' and is_active),
    'mine', (select row_to_json(p) from public.teacher_portfolios p where p.user_id = auth.uid()))
$$;

create or replace function public.buy_portfolio() returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _o json; _plan text; _b public.portfolio_purchases; _pay public.payment_requests;
begin
  if not exists (select 1 from public.teacher_profiles where user_id = _me and verification_status in ('verified', 'active')) then
    raise exception 'verified teachers only' using errcode = 'TS403';
  end if;
  _o := public.portfolio_offer();
  _plan := case when (_o ->> 'founders_active')::boolean and (_o ->> 'founders_left')::int > 0 then 'portfolio_founders' else 'portfolio_year' end;
  select * into _b from public.portfolio_purchases where teacher_id = _me and status = 'awaiting_payment';
  if found and exists (select 1 from public.payment_requests where id = _b.payment_request_id and status = 'pending') then
    return json_build_object('payment_request_id', _b.payment_request_id);
  end if;
  if not found then insert into public.portfolio_purchases (teacher_id, plan) values (_me, _plan) returning * into _b; end if;
  _pay := public.create_payment_request(_b.plan, 'portfolio_purchases', _b.id, null);
  update public.portfolio_purchases set payment_request_id = _pay.id where id = _b.id;
  return json_build_object('payment_request_id', _pay.id);
end $$;

create or replace function private.after_portfolio_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare _b public.portfolio_purchases; _slug text;
begin
  if new.service_code not like 'portfolio_%' or old.status <> 'pending' then return new; end if;
  select * into _b from public.portfolio_purchases where id = new.ref_id;
  if new.status = 'approved' then
    update public.portfolio_purchases set status = 'active' where id = _b.id;
    _slug := lower(coalesce((select tsc_id from public.teacher_profiles where user_id = _b.teacher_id), substr(_b.teacher_id::text, 1, 8)));
    insert into public.teacher_portfolios (user_id, enabled, started_at, expires_at, vanity_slug)
    values (_b.teacher_id, true, now(), now() + interval '1 year', _slug)
    on conflict (user_id) do update set enabled = true, started_at = coalesce(public.teacher_portfolios.started_at, now()),
      expires_at = greatest(coalesce(public.teacher_portfolios.expires_at, now()), now()) + interval '1 year',
      vanity_slug = coalesce(public.teacher_portfolios.vanity_slug, excluded.vanity_slug);
    perform private.notify(_b.teacher_id, 'portfolio', 'Premium Portfolio চালু 🎉', 'এখন Portfolio editor থেকে নিজের brand page সাজান।', '{}'::jsonb);
  elsif new.status = 'rejected' then
    update public.payment_requests set trx_id = null where id = new.id;
  end if;
  return new;
end $$;
create trigger payment_requests_portfolio after update of status on public.payment_requests for each row execute function private.after_portfolio_payment();

create or replace function private.expire_portfolios() returns int
language sql security definer set search_path = '' as $$
  with x as (update public.teacher_portfolios set enabled = false where enabled and expires_at < now() returning 1) select count(*)::int from x
$$;
select cron.schedule('expire-portfolios', '41 2 * * *', $$select private.expire_portfolios()$$);

create or replace function public.save_portfolio(_p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _slug text := lower(regexp_replace(coalesce(_p ->> 'vanity_slug', ''), '[^a-zA-Z0-9-]', '', 'g'));
begin
  if not exists (select 1 from public.teacher_portfolios where user_id = _me and enabled) then raise exception 'portfolio not active' using errcode = 'TS403'; end if;
  if char_length(_slug) < 3 then raise exception 'slug too short' using errcode = 'TS422'; end if;
  if exists (select 1 from public.teacher_portfolios where vanity_slug = _slug and user_id <> _me) then raise exception 'slug taken' using errcode = 'TS409'; end if;
  if private.find_contact(concat_ws(' ', _p ->> 'tagline', _p ->> 'signature_quote', _p ->> 'brand_name')) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  update public.teacher_portfolios set vanity_slug = _slug, tagline = left(_p ->> 'tagline', 300), signature_quote = left(_p ->> 'signature_quote', 300),
         brand_name = left(_p ->> 'brand_name', 80), accent_color = coalesce(nullif(_p ->> 'accent_color', ''), accent_color),
         cover_banner_url = nullif(_p ->> 'cover_banner_url', ''), intro_video_url = nullif(_p ->> 'intro_video_url', ''),
         brand_logo_url = nullif(_p ->> 'brand_logo_url', ''), updated_at = now(), last_active_at = now()
   where user_id = _me;
  delete from public.portfolio_faqs where teacher_id = _me;
  insert into public.portfolio_faqs (teacher_id, question, answer, sort_order)
  select _me, left(f ->> 'question', 200), left(f ->> 'answer', 1500), ord from jsonb_array_elements(coalesce(_p -> 'faqs', '[]')) with ordinality as x(f, ord)
  where coalesce(trim(f ->> 'question'), '') <> '';
  delete from public.portfolio_courses where teacher_id = _me;
  insert into public.portfolio_courses (teacher_id, title, level, description, fee_text, sort_order)
  select _me, left(c ->> 'title', 160), c ->> 'level', left(c ->> 'description', 1500), left(c ->> 'fee_text', 60), ord from jsonb_array_elements(coalesce(_p -> 'courses', '[]')) with ordinality as x(c, ord)
  where coalesce(trim(c ->> 'title'), '') <> '';
end $$;

create or replace function public.my_portfolio() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('portfolio', (select row_to_json(p) from public.teacher_portfolios p where p.user_id = auth.uid()),
    'faqs', (select coalesce(json_agg(f order by f.sort_order), '[]') from public.portfolio_faqs f where f.teacher_id = auth.uid()),
    'courses', (select coalesce(json_agg(c order by c.sort_order), '[]') from public.portfolio_courses c where c.teacher_id = auth.uid()),
    'leads', (select coalesce(json_agg(l order by l.created_at desc), '[]') from public.portfolio_leads l where l.teacher_id = auth.uid()),
    'offer', public.portfolio_offer())
$$;

create or replace function public.get_portfolio(_slug text) returns json
language plpgsql security definer set search_path = '' as $$
declare _p public.teacher_portfolios; _t public.teacher_profiles;
begin
  select * into _p from public.teacher_portfolios where vanity_slug = lower(_slug) and enabled;
  if not found then return null; end if;
  select * into _t from public.teacher_profiles where user_id = _p.user_id and verification_status in ('verified', 'active');
  if not found then return null; end if;
  update public.teacher_portfolios set view_count = view_count + 1 where user_id = _p.user_id;
  return json_build_object(
    'portfolio', json_build_object('slug', _p.vanity_slug, 'brand_name', _p.brand_name, 'tagline', _p.tagline, 'signature_quote', _p.signature_quote,
       'accent_color', coalesce(_p.accent_color, _p.theme_accent), 'cover_banner_url', _p.cover_banner_url, 'intro_video_url', _p.intro_video_url, 'brand_logo_url', _p.brand_logo_url),
    'teacher', public.get_public_teacher(_t.tsc_id),
    'faqs', (select coalesce(json_agg(json_build_object('q', f.question, 'a', f.answer) order by f.sort_order), '[]') from public.portfolio_faqs f where f.teacher_id = _p.user_id),
    'courses', (select coalesce(json_agg(json_build_object('title', c.title, 'level', c.level, 'description', c.description, 'fee', c.fee_text) order by c.sort_order), '[]')
                from public.portfolio_courses c where c.teacher_id = _p.user_id),
    'stories', public.list_success_stories(_t.tsc_id),
    'reviews', public.get_teacher_reviews(_t.tsc_id, 10),
    'extras', public.get_teacher_extras(_t.tsc_id));
end $$;

create or replace function public.list_portfolio_slugs() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.vanity_slug), '{}') from public.teacher_portfolios p join public.teacher_profiles t on t.user_id = p.user_id
  where p.enabled and p.vanity_slug is not null and t.verification_status in ('verified', 'active')
$$;

create or replace function public.submit_portfolio_lead(_slug text, _p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare _t uuid; _phone text := regexp_replace(coalesce(_p ->> 'phone', ''), '[^0-9]', '', 'g');
begin
  select user_id into _t from public.teacher_portfolios where vanity_slug = lower(_slug) and enabled;
  if _t is null then raise exception 'not found' using errcode = 'TS404'; end if;
  if _phone !~ '^(88)?01[3-9][0-9]{8}$' then raise exception 'invalid phone' using errcode = 'TS422'; end if;
  if (select count(*) from public.portfolio_leads where phone = right(_phone, 11) and created_at > now() - interval '1 day') >= 3 then raise exception 'too many' using errcode = 'TS429'; end if;
  insert into public.portfolio_leads (teacher_id, name, phone, class_level, message) values (_t, left(trim(_p ->> 'name'), 80), right(_phone, 11), left(_p ->> 'class_level', 60), left(_p ->> 'message', 1000));
  perform private.notify(_t, 'portfolio', 'Portfolio থেকে নতুন lead 📩', format('%s — %s', left(trim(_p ->> 'name'), 40), coalesce(_p ->> 'class_level', '')), '{}'::jsonb);
end $$;

create or replace function public.update_lead(_id uuid, _status text) returns void
language sql security definer set search_path = '' as $$
  update public.portfolio_leads set status = _status where id = _id and teacher_id = auth.uid();
$$;

create or replace function public.admin_set_portfolio(_user uuid, _enabled boolean, _months int default 12) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  insert into public.teacher_portfolios (user_id, enabled, started_at, expires_at, vanity_slug)
  values (_user, _enabled, now(), now() + make_interval(months => _months), lower((select tsc_id from public.teacher_profiles where user_id = _user)))
  on conflict (user_id) do update set enabled = _enabled, expires_at = case when _enabled then greatest(coalesce(public.teacher_portfolios.expires_at, now()), now()) + make_interval(months => _months) else public.teacher_portfolios.expires_at end;
  perform public.log_admin_action('portfolio_set', 'teacher_portfolios', _user, jsonb_build_object('enabled', _enabled, 'months', _months));
end $$;

-- Old FAQs.
insert into public.portfolio_faqs (id, teacher_id, question, answer, sort_order)
select f.id, t.user_id, f.question, f.answer, coalesce(f.sort_order::int, 0) from legacy.teacher_faqs f join public.teacher_profiles t on t.id = f.teacher_id
on conflict do nothing;

revoke all on function private.after_portfolio_payment(), private.expire_portfolios() from public, anon, authenticated;
revoke all on function public.buy_portfolio(), public.save_portfolio(jsonb), public.my_portfolio(), public.update_lead(uuid, text), public.admin_set_portfolio(uuid, boolean, int) from public, anon;
grant execute on function public.buy_portfolio(), public.save_portfolio(jsonb), public.my_portfolio(), public.update_lead(uuid, text), public.admin_set_portfolio(uuid, boolean, int) to authenticated;
revoke all on function public.portfolio_offer(), public.get_portfolio(text), public.list_portfolio_slugs(), public.submit_portfolio_lead(text, jsonb) from public;
grant execute on function public.portfolio_offer(), public.get_portfolio(text), public.list_portfolio_slugs(), public.submit_portfolio_lead(text, jsonb) to anon, authenticated;
