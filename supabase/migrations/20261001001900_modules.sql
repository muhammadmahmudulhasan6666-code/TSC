-- Modules: MyNotes marketplace (seller 70 % / TSC 30 %), Free Materials, আলাপ-সালাপ community, Success Stories,
-- referrals/ambassadors. Old-site rows and files are carried over.

-- ── MyNotes ─────────────────────────────────────────────────────────────────────────────────────────────────
insert into public.service_prices (code, audience, name_bn, name_en, price_bdt, is_active, sort_order)
values ('note_purchase', 'student', 'MyNotes — নোট কেনা', 'MyNotes — note purchase', 0, true, 90)
on conflict (code) do nothing;

create sequence public.note_code_seq;
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('N' || nextval('public.note_code_seq')),
  seller_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 160),
  description text check (char_length(description) <= 3000),
  item_type text not null default 'note' check (item_type in ('note', 'guide', 'solution', 'question_bank')),
  subject text,
  class_level text,
  language text default 'bn',
  pages int,
  price_bdt int not null check (price_bdt between 0 and 5000),
  status text not null default 'pending_review' check (status in ('draft', 'pending_review', 'live', 'rejected', 'takedown')),
  full_key text,          -- private R2 key of the full PDF
  preview_url text,       -- public preview PDF (watermarked sample pages)
  cover_url text,
  byline text,            -- shown instead of the seller's name when set (e.g. "TSC Team")
  featured boolean not null default false,
  sales_count int not null default 0,
  view_count int not null default 0,
  love_count int not null default 0,
  rating_avg numeric(3, 2),
  rejection_reason text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_live_idx on public.notes (status, featured desc, created_at desc);
create trigger notes_touch before update on public.notes for each row execute function private.touch_updated_at();
alter table public.notes enable row level security;
create policy read_live on public.notes for select to anon, authenticated using (status = 'live' or seller_id = (select auth.uid()) or private.is_admin());

create table public.note_purchases (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  buyer_id uuid not null references auth.users (id) on delete cascade,
  amount_bdt int not null,
  share_pct int not null,
  seller_share_bdt int not null,
  platform_share_bdt int not null,
  payment_request_id uuid references public.payment_requests (id),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'payment_review', 'paid', 'refunded', 'cancelled')),
  download_count int not null default 0,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (note_id, buyer_id)
);
alter table public.note_purchases enable row level security;
create policy own_or_admin on public.note_purchases for select to authenticated using (buyer_id = (select auth.uid()) or private.is_admin());

create table public.note_reviews (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  buyer_id uuid not null references auth.users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 500),
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (note_id, buyer_id)
);
alter table public.note_reviews enable row level security;
create policy read_approved on public.note_reviews for select to anon, authenticated using (status = 'approved' or buyer_id = (select auth.uid()) or private.is_admin());

create table public.note_ledger (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users (id) on delete cascade,
  entry_type text not null check (entry_type in ('sale', 'payout', 'adjustment', 'refund')),
  amount_bdt int not null,               -- + earnings, − payouts/refunds
  purchase_id uuid,
  payout_id uuid,
  note text,
  created_at timestamptz not null default now()
);
create index note_ledger_seller_idx on public.note_ledger (seller_id, created_at desc);
alter table public.note_ledger enable row level security;
create policy own_or_admin on public.note_ledger for select to authenticated using (seller_id = (select auth.uid()) or private.is_admin());

create table public.note_payouts (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users (id) on delete cascade,
  amount_bdt int not null check (amount_bdt > 0),
  method text not null default 'bkash' check (method in ('bkash', 'nagad', 'rocket')),
  recipient_number text not null,
  status text not null default 'requested' check (status in ('requested', 'paid', 'rejected')),
  admin_trx_id text,
  admin_note text,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.note_payouts enable row level security;
create policy own_or_admin on public.note_payouts for select to authenticated using (seller_id = (select auth.uid()) or private.is_admin());

create table public.content_loves (
  content_type text not null check (content_type in ('note', 'material', 'post', 'media')),
  content_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (content_type, content_id, user_id)
);
alter table public.content_loves enable row level security;
create policy own on public.content_loves for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.toggle_love(_type text, _id uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare _n int; _me uuid := auth.uid();
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  delete from public.content_loves where content_type = _type and content_id = _id and user_id = _me;
  if not found then insert into public.content_loves (content_type, content_id, user_id) values (_type, _id, _me); end if;
  select count(*) into _n from public.content_loves where content_type = _type and content_id = _id;
  if _type = 'note' then update public.notes set love_count = _n where id = _id;
  elsif _type = 'material' then update public.free_materials set love_count = _n where id = _id;
  elsif _type = 'post' then update public.community_posts set love_count = _n where id = _id;
  elsif _type = 'media' then update public.teacher_media set love_count = _n where id = _id;
  end if;
  return _n;
end $$;

create or replace function public.list_notes(_q text default null, _subject text default null, _limit int default 48) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x), '[]') from (
    select n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.pages, n.price_bdt, n.preview_url, n.cover_url,
           n.sales_count, n.love_count, n.rating_avg, n.featured, n.created_at,
           coalesce(n.byline, (select coalesce(t.full_name, s.full_name) from auth.users u left join public.teacher_profiles t on t.user_id = u.id
                                left join public.student_profiles s on s.user_id = u.id where u.id = n.seller_id)) as seller_name,
           (select coalesce(t.tsc_id, s.tsc_id) from auth.users u left join public.teacher_profiles t on t.user_id = u.id
             left join public.student_profiles s on s.user_id = u.id where u.id = n.seller_id) as seller_tsc_id,
           exists (select 1 from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid() and p.status = 'paid') as owned
    from public.notes n
    where n.status = 'live' and (_q is null or _q = '' or concat_ws(' ', n.title, n.description, n.subject, n.code) ilike '%' || _q || '%')
      and (_subject is null or n.subject = _subject)
    order by n.featured desc, n.sales_count desc, n.created_at desc limit least(_limit, 100)
  ) x
$$;

create or replace function public.get_note(_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('note', x, 'reviews', (select coalesce(json_agg(json_build_object('rating', r.rating, 'comment', r.comment, 'created_at', r.created_at,
             'name', split_part(coalesce((select full_name from public.student_profiles where user_id = r.buyer_id), 'TSC'), ' ', 1)) order by r.created_at desc), '[]')
           from public.note_reviews r where r.note_id = x.id and r.status = 'approved'))
  from (select n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.language, n.pages, n.price_bdt, n.preview_url, n.cover_url,
               n.sales_count, n.love_count, n.rating_avg, n.status, n.created_at,
               coalesce(n.byline, (select coalesce(t.full_name, s.full_name) from auth.users u left join public.teacher_profiles t on t.user_id = u.id
                                    left join public.student_profiles s on s.user_id = u.id where u.id = n.seller_id)) as seller_name,
               (select p.status from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid()) as my_purchase,
               (select p.payment_request_id from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid()) as my_payment_request,
               n.seller_id = auth.uid() as is_mine
        from public.notes n where upper(n.code) = upper(_code) and (n.status = 'live' or n.seller_id = auth.uid() or private.is_admin())) x
$$;

create or replace function public.buy_note(_note uuid, _voucher uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  _me uuid := auth.uid(); _n public.notes; _p public.note_purchases; _pct int; _v public.vouchers; _disc int := 0; _pay public.payment_requests;
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  select * into _n from public.notes where id = _note and status = 'live';
  if not found then raise exception 'note not available' using errcode = 'TS404'; end if;
  if _n.seller_id = _me then raise exception 'you own this note' using errcode = 'TS409'; end if;
  select * into _p from public.note_purchases where note_id = _note and buyer_id = _me;
  if found and _p.status in ('paid', 'payment_review') then return json_build_object('purchase_id', _p.id, 'status', _p.status); end if;
  if found and exists (select 1 from public.payment_requests where id = _p.payment_request_id and status = 'pending') then
    return json_build_object('purchase_id', _p.id, 'payment_request_id', _p.payment_request_id);
  end if;
  _pct := coalesce((select (value ->> 'seller_share_pct')::int from public.platform_settings where key = 'mynotes'), 70);
  if not found then
    insert into public.note_purchases (note_id, buyer_id, amount_bdt, share_pct, seller_share_bdt, platform_share_bdt)
    values (_note, _me, _n.price_bdt, _pct, round(_n.price_bdt * _pct / 100.0), _n.price_bdt - round(_n.price_bdt * _pct / 100.0)) returning * into _p;
  end if;
  if _voucher is not null then
    select * into _v from public.vouchers where id = _voucher and user_id = _me and redeemed_at is null for update;
    if found then _disc := least(_v.amount_bdt, _n.price_bdt); end if;
  end if;
  insert into public.payment_requests (user_id, service_code, ref_table, ref_id, list_price_bdt, discount_bdt, amount_bdt, voucher_id, reference_code)
  values (_me, 'note_purchase', 'note_purchases', _p.id, _n.price_bdt, _disc, _n.price_bdt - _disc, case when _disc > 0 then _voucher end,
          'TSC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)))
  returning * into _pay;
  update public.note_purchases set payment_request_id = _pay.id, status = case when _pay.amount_bdt = 0 then 'payment_review' else 'awaiting_payment' end where id = _p.id;
  return json_build_object('purchase_id', _p.id, 'payment_request_id', _pay.id, 'amount_bdt', _pay.amount_bdt);
end $$;

create or replace function private.after_note_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare _p public.note_purchases; _n public.notes;
begin
  if new.service_code <> 'note_purchase' then return new; end if;
  if new.trx_id is not null and old.trx_id is null then
    update public.note_purchases set status = 'payment_review' where payment_request_id = new.id and status = 'awaiting_payment';
  end if;
  if old.status = 'pending' and new.status <> 'pending' then
    select * into _p from public.note_purchases where id = new.ref_id;
    select * into _n from public.notes where id = _p.note_id;
    if new.status = 'approved' then
      update public.note_purchases set status = 'paid', paid_at = now() where id = _p.id;
      update public.notes set sales_count = sales_count + 1 where id = _n.id;
      -- The seller's share is on the list price; a voucher discount is TSC's cost, never the seller's.
      insert into public.note_ledger (seller_id, entry_type, amount_bdt, purchase_id, note) values (_n.seller_id, 'sale', _p.seller_share_bdt, _p.id, _n.code);
      perform private.notify(_p.buyer_id, 'mynotes', 'নোট আপনার library-তে 📚', format('%s এখন download করা যাবে।', _n.title), jsonb_build_object('note', _n.code));
      perform private.notify(_n.seller_id, 'mynotes', format('আপনার নোট বিক্রি হয়েছে — +৳%s', _p.seller_share_bdt), _n.title, jsonb_build_object('note', _n.code));
    elsif new.status = 'rejected' then
      update public.note_purchases set status = 'awaiting_payment' where id = _p.id;
      update public.payment_requests set trx_id = null where id = new.id;
    elsif new.status in ('refund_due', 'refunded') then
      update public.note_purchases set status = 'refunded' where id = _p.id;
    end if;
  end if;
  return new;
end $$;
create trigger payment_requests_notes after update on public.payment_requests for each row execute function private.after_note_payment();

-- Used by /api/note: who may download, and what to stamp on every page.
create or replace function public.note_download_info(_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _n public.notes; _ok boolean;
begin
  select * into _n from public.notes where upper(code) = upper(_code);
  if not found or _me is null then return null; end if;
  _ok := _n.seller_id = _me or private.is_admin()
      or exists (select 1 from public.note_purchases where note_id = _n.id and buyer_id = _me and status = 'paid');
  if not _ok then return null; end if;
  update public.note_purchases set download_count = download_count + 1 where note_id = _n.id and buyer_id = _me;
  return json_build_object('key', _n.full_key, 'title', _n.title, 'code', _n.code, 'email', (select email from auth.users where id = _me),
    'tsc_id', (select coalesce((select tsc_id from public.student_profiles where user_id = _me), (select tsc_id from public.teacher_profiles where user_id = _me))),
    'name', (select coalesce((select full_name from public.student_profiles where user_id = _me), (select full_name from public.teacher_profiles where user_id = _me))));
end $$;

create or replace function public.my_library() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('code', n.code, 'title', n.title, 'subject', n.subject, 'pages', n.pages, 'paid_at', p.paid_at, 'status', p.status,
         'payment_request_id', p.payment_request_id, 'reviewed', exists (select 1 from public.note_reviews r where r.note_id = n.id and r.buyer_id = p.buyer_id)) order by p.created_at desc), '[]')
  from public.note_purchases p join public.notes n on n.id = p.note_id where p.buyer_id = auth.uid()
$$;

create or replace function public.review_note(_code text, _rating int, _comment text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _n public.notes;
begin
  select * into _n from public.notes where upper(code) = upper(_code);
  if not exists (select 1 from public.note_purchases where note_id = _n.id and buyer_id = auth.uid() and status = 'paid') then raise exception 'buyers only' using errcode = 'TS403'; end if;
  if private.find_contact(_comment) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  insert into public.note_reviews (note_id, buyer_id, rating, comment) values (_n.id, auth.uid(), _rating, nullif(trim(_comment), ''))
  on conflict (note_id, buyer_id) do update set rating = excluded.rating, comment = excluded.comment, created_at = now();
  update public.notes set rating_avg = (select round(avg(rating)::numeric, 2) from public.note_reviews where note_id = _n.id and status = 'approved') where id = _n.id;
end $$;

-- Seller side
create or replace function public.submit_note(_p jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _id uuid := nullif(_p ->> 'id', '')::uuid; _n public.notes;
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  if coalesce(_p ->> 'full_key', '') <> '' and not exists (select 1 from public.media_files where key = _p ->> 'full_key' and owner_id = _me and kind = 'note') then
    raise exception 'bad file' using errcode = 'TS403';
  end if;
  if private.find_contact(concat_ws(' ', _p ->> 'title', _p ->> 'description')) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  if _id is null then
    insert into public.notes (seller_id, title, description, item_type, subject, class_level, language, pages, price_bdt, full_key, status)
    values (_me, trim(_p ->> 'title'), nullif(trim(_p ->> 'description'), ''), coalesce(_p ->> 'item_type', 'note'), _p ->> 'subject', _p ->> 'class_level',
            coalesce(_p ->> 'language', 'bn'), nullif(_p ->> 'pages', '')::int, round((_p ->> 'price_bdt')::numeric / 10) * 10, nullif(_p ->> 'full_key', ''), 'pending_review')
    returning * into _n;
  else
    update public.notes set title = trim(_p ->> 'title'), description = nullif(trim(_p ->> 'description'), ''), item_type = coalesce(_p ->> 'item_type', item_type),
           subject = _p ->> 'subject', class_level = _p ->> 'class_level', language = coalesce(_p ->> 'language', language), pages = nullif(_p ->> 'pages', '')::int,
           price_bdt = round((_p ->> 'price_bdt')::numeric / 10) * 10, full_key = coalesce(nullif(_p ->> 'full_key', ''), full_key),
           status = case when status = 'live' then 'live' else 'pending_review' end
     where id = _id and seller_id = _me returning * into _n;
    if not found then raise exception 'not yours' using errcode = 'TS403'; end if;
  end if;
  return json_build_object('id', _n.id, 'code', _n.code, 'status', _n.status);
end $$;

create or replace function public.seller_dashboard() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'notes', (select coalesce(json_agg(json_build_object('id', n.id, 'code', n.code, 'title', n.title, 'status', n.status, 'price_bdt', n.price_bdt, 'sales_count', n.sales_count,
               'view_count', n.view_count, 'love_count', n.love_count, 'rating_avg', n.rating_avg, 'rejection_reason', n.rejection_reason, 'subject', n.subject,
               'class_level', n.class_level, 'description', n.description, 'item_type', n.item_type, 'pages', n.pages, 'has_file', n.full_key is not null) order by n.created_at desc), '[]')
             from public.notes n where n.seller_id = auth.uid()),
    'earned', (select coalesce(sum(amount_bdt), 0) from public.note_ledger where seller_id = auth.uid() and entry_type = 'sale'),
    'balance', (select coalesce(sum(amount_bdt), 0) from public.note_ledger where seller_id = auth.uid()),
    'pending_payout', (select coalesce(sum(amount_bdt), 0) from public.note_payouts where seller_id = auth.uid() and status = 'requested'),
    'ledger', (select coalesce(json_agg(l order by l.created_at desc), '[]') from (select entry_type, amount_bdt, note, created_at from public.note_ledger where seller_id = auth.uid() limit 100) l),
    'payouts', (select coalesce(json_agg(p order by p.created_at desc), '[]') from public.note_payouts p where p.seller_id = auth.uid()),
    'share_pct', coalesce((select (value ->> 'seller_share_pct')::int from public.platform_settings where key = 'mynotes'), 70)
  )
$$;

create or replace function public.request_payout(_amount int, _method text, _number text) returns void
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _bal int;
begin
  select coalesce(sum(amount_bdt), 0) into _bal from public.note_ledger where seller_id = _me;
  _bal := _bal - coalesce((select sum(amount_bdt) from public.note_payouts where seller_id = _me and status = 'requested'), 0);
  if _amount < 100 then raise exception 'minimum payout is ৳100' using errcode = 'TS422'; end if;
  if _amount > _bal then raise exception 'not enough balance' using errcode = 'TS422'; end if;
  if regexp_replace(coalesce(_number, ''), '[^0-9]', '', 'g') !~ '^(88)?01[3-9][0-9]{8}$' then raise exception 'invalid number' using errcode = 'TS423'; end if;
  insert into public.note_payouts (seller_id, amount_bdt, method, recipient_number) values (_me, _amount, _method, right(regexp_replace(_number, '[^0-9]', '', 'g'), 11));
  perform private.notify(r.user_id, 'mynotes', 'নতুন payout request', format('৳%s', _amount), '{}'::jsonb) from public.user_roles r where r.role = 'super_admin';
end $$;

-- Admin side
create or replace function public.admin_notes_overview() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'notes', (select coalesce(json_agg(json_build_object('id', n.id, 'code', n.code, 'title', n.title, 'status', n.status, 'price_bdt', n.price_bdt, 'sales_count', n.sales_count,
               'full_key', n.full_key, 'preview_url', n.preview_url, 'featured', n.featured, 'byline', n.byline, 'subject', n.subject, 'created_at', n.created_at,
               'seller', private.person_card(n.seller_id)) order by n.created_at desc), '[]') from public.notes n),
    'payouts', (select coalesce(json_agg(json_build_object('id', p.id, 'amount_bdt', p.amount_bdt, 'method', p.method, 'recipient_number', p.recipient_number, 'status', p.status,
               'created_at', p.created_at, 'seller', private.person_card(p.seller_id),
               'balance', (select coalesce(sum(amount_bdt), 0) from public.note_ledger l where l.seller_id = p.seller_id)) order by p.created_at desc), '[]') from public.note_payouts p),
    'sales_total', (select coalesce(sum(amount_bdt), 0) from public.note_purchases where status = 'paid'),
    'platform_total', (select coalesce(sum(platform_share_bdt), 0) from public.note_purchases where status = 'paid')
  ) end
$$;

create or replace function public.admin_review_note(_id uuid, _status text, _reason text default null, _price int default null, _preview_url text default null, _featured boolean default null, _byline text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _n public.notes;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.notes set status = coalesce(_status, status), rejection_reason = case when _status = 'rejected' then _reason else rejection_reason end,
         price_bdt = coalesce(_price, price_bdt), preview_url = coalesce(nullif(_preview_url, ''), preview_url), featured = coalesce(_featured, featured),
         byline = case when _byline is null then byline else nullif(_byline, '') end,
         approved_at = case when _status = 'live' and approved_at is null then now() else approved_at end
   where id = _id returning * into _n;
  if _status is not null then
    perform private.notify(_n.seller_id, 'mynotes', case _status when 'live' then 'আপনার নোট এখন MyNotes-এ live 🎉' when 'rejected' then 'নোট প্রকাশ করা যায়নি' else 'নোটের status বদলেছে' end,
      coalesce(_reason, _n.title), jsonb_build_object('note', _n.code));
  end if;
  perform public.log_admin_action('note_reviewed', 'notes', _id, jsonb_build_object('status', _status, 'price', _price, 'reason', _reason));
end $$;

create or replace function public.admin_process_payout(_id uuid, _paid boolean, _trx text default null, _note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _p public.note_payouts;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.note_payouts set status = case when _paid then 'paid' else 'rejected' end, admin_trx_id = _trx, admin_note = _note, processed_at = now()
   where id = _id and status = 'requested' returning * into _p;
  if not found then raise exception 'not pending'; end if;
  if _paid then
    insert into public.note_ledger (seller_id, entry_type, amount_bdt, payout_id, note) values (_p.seller_id, 'payout', -_p.amount_bdt, _p.id, _trx);
  end if;
  perform private.notify(_p.seller_id, 'mynotes', case when _paid then format('৳%s পাঠানো হয়েছে 💸', _p.amount_bdt) else 'Payout request বাতিল' end,
    coalesce(_note, coalesce('TrxID: ' || _trx, '')), '{}'::jsonb);
  perform public.log_admin_action('payout_processed', 'note_payouts', _id, jsonb_build_object('paid', _paid, 'trx', _trx));
end $$;

-- ── Free Materials ──────────────────────────────────────────────────────────────────────────────────────────
create table public.free_materials (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 200),
  description text check (char_length(description) <= 2000),
  subject text,
  class_level text,
  file_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  download_count int not null default 0,
  view_count int not null default 0,
  love_count int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.free_materials enable row level security;
create policy read_approved on public.free_materials for select to anon, authenticated using (status = 'approved' or uploader_id = (select auth.uid()) or private.is_admin());

create or replace function public.list_free_materials(_q text default null) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.created_at desc), '[]') from (
    select m.id, m.title, m.description, m.subject, m.class_level, m.file_url, m.download_count, m.love_count, m.created_at,
           private.person_card(m.uploader_id) ->> 'full_name' as uploader, private.person_card(m.uploader_id) ->> 'tsc_id' as uploader_tsc_id
    from public.free_materials m where m.status = 'approved' and (_q is null or _q = '' or concat_ws(' ', m.title, m.description, m.subject) ilike '%' || _q || '%')
    limit 200) x
$$;

create or replace function public.submit_free_material(_p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _id uuid;
begin
  if not exists (select 1 from public.media_files where key = _p ->> 'key' and owner_id = _me and kind = 'material') then raise exception 'bad file' using errcode = 'TS403'; end if;
  if private.find_contact(concat_ws(' ', _p ->> 'title', _p ->> 'description')) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  insert into public.free_materials (uploader_id, title, description, subject, class_level, file_url, status)
  values (_me, trim(_p ->> 'title'), nullif(trim(_p ->> 'description'), ''), _p ->> 'subject', _p ->> 'class_level', 'https://media.tscmmh.bd/' || (_p ->> 'key'),
          case when private.is_admin() then 'approved' else 'pending' end)
  returning id into _id;
  return _id;
end $$;

create or replace function public.count_material_download(_id uuid) returns void
language sql security definer set search_path = '' as $$ update public.free_materials set download_count = download_count + 1 where id = _id and status = 'approved'; $$;

create or replace function public.admin_review_material(_id uuid, _approve boolean, _reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _m public.free_materials;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.free_materials set status = case when _approve then 'approved' else 'rejected' end, rejection_reason = _reason where id = _id returning * into _m;
  perform private.notify(_m.uploader_id, 'material', case when _approve then 'আপনার Free Material প্রকাশিত হয়েছে 🎁' else 'Free Material প্রকাশ হয়নি' end, coalesce(_reason, _m.title), '{}'::jsonb);
end $$;

-- ── আলাপ-সালাপ community ────────────────────────────────────────────────────────────────────────────────────
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('thought', 'inspiration', 'success_story', 'experience', 'question')),
  body text not null check (char_length(body) between 1 and 5000),
  image_url text,
  bg_style text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  pinned boolean not null default false,
  love_count int not null default 0,
  comment_count int not null default 0,
  rejection_reason text,
  created_at timestamptz not null default now()
);
create index community_posts_feed_idx on public.community_posts (status, pinned desc, created_at desc);
alter table public.community_posts enable row level security;
create policy read_approved on public.community_posts for select to anon, authenticated using (status = 'approved' or user_id = (select auth.uid()) or private.is_admin());

create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'approved' check (status in ('approved', 'hidden')),
  created_at timestamptz not null default now()
);
alter table public.community_comments enable row level security;
create policy read_visible on public.community_comments for select to anon, authenticated using (status = 'approved' or private.is_admin());

create or replace function public.community_feed(_category text default null, _limit int default 30, _offset int default 0) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x), '[]') from (
    select p.id, p.category, p.body, p.image_url, p.bg_style, p.pinned, p.love_count, p.comment_count, p.created_at,
           private.person_card(p.user_id) as author,
           exists (select 1 from public.content_loves l where l.content_type = 'post' and l.content_id = p.id and l.user_id = auth.uid()) as loved,
           (select coalesce(json_agg(json_build_object('id', c.id, 'body', c.body, 'created_at', c.created_at, 'author', private.person_card(c.user_id)) order by c.created_at), '[]')
            from public.community_comments c where c.post_id = p.id and c.status = 'approved') as comments
    from public.community_posts p where p.status = 'approved' and (_category is null or p.category = _category)
    order by p.pinned desc, p.created_at desc limit least(_limit, 60) offset _offset) x
$$;

create or replace function public.create_post(_category text, _body text, _image_key text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _id uuid;
begin
  if _me is null then raise exception 'login required' using errcode = 'TS401'; end if;
  if private.find_contact(_body) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  if (select count(*) from public.community_posts where user_id = _me and created_at > now() - interval '1 day') >= 5 then raise exception 'too many posts today' using errcode = 'TS429'; end if;
  if _image_key is not null and not exists (select 1 from public.media_files where key = _image_key and owner_id = _me and kind = 'community') then raise exception 'bad file'; end if;
  insert into public.community_posts (user_id, category, body, image_url, status)
  values (_me, _category, trim(_body), case when _image_key is not null then 'https://media.tscmmh.bd/' || _image_key end,
          case when private.is_admin() then 'approved' else 'pending' end) returning id into _id;
  return _id;
end $$;

create or replace function public.comment_post(_post uuid, _body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required' using errcode = 'TS401'; end if;
  if private.find_contact(_body) is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  if not exists (select 1 from public.community_posts where id = _post and status = 'approved') then raise exception 'post not found'; end if;
  insert into public.community_comments (post_id, user_id, body) values (_post, auth.uid(), left(trim(_body), 1000));
  update public.community_posts set comment_count = (select count(*) from public.community_comments where post_id = _post and status = 'approved') where id = _post;
end $$;

create or replace function public.admin_moderate_post(_id uuid, _status text, _pinned boolean default null, _reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare _p public.community_posts;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.community_posts set status = coalesce(_status, status), pinned = coalesce(_pinned, pinned), rejection_reason = _reason where id = _id returning * into _p;
  if _status in ('approved', 'rejected') then
    perform private.notify(_p.user_id, 'community', case _status when 'approved' then 'আপনার post আলাপ-সালাপে প্রকাশিত 🎉' else 'Post প্রকাশ করা যায়নি' end, coalesce(_reason, left(_p.body, 80)), '{}'::jsonb);
  end if;
end $$;

create or replace function public.admin_hide_comment(_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare _post uuid;
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.community_comments set status = 'hidden' where id = _id returning post_id into _post;
  update public.community_posts set comment_count = (select count(*) from public.community_comments where post_id = _post and status = 'approved') where id = _post;
end $$;

-- ── Success stories (teacher-submitted student results, admin-approved) ─────────────────────────────────────
create table public.success_stories (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  student_name text not null,
  achievement text not null,
  institution text,
  subject text,
  year text,
  grade text,
  story text check (char_length(story) <= 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.success_stories enable row level security;
create policy read_approved on public.success_stories for select to anon, authenticated using (status = 'approved' or teacher_id = (select auth.uid()) or private.is_admin());

create or replace function public.list_success_stories(_tsc_id text default null) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.created_at desc), '[]') from (
    select s.id, s.student_name, s.achievement, s.institution, s.subject, s.year, s.grade, s.story, s.created_at, private.person_card(s.teacher_id) as teacher
    from public.success_stories s join public.teacher_profiles t on t.user_id = s.teacher_id
    where s.status = 'approved' and (_tsc_id is null or upper(t.tsc_id) = upper(_tsc_id)) limit 200) x
$$;

create or replace function public.submit_success_story(_p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare _id uuid;
begin
  if not private.has_role(auth.uid(), 'teacher') then raise exception 'teachers only' using errcode = 'TS403'; end if;
  if private.find_contact(_p ->> 'story') is not null then raise exception 'contact details are not allowed' using errcode = 'TS422'; end if;
  insert into public.success_stories (teacher_id, student_name, achievement, institution, subject, year, grade, story)
  values (auth.uid(), trim(_p ->> 'student_name'), trim(_p ->> 'achievement'), _p ->> 'institution', _p ->> 'subject', _p ->> 'year', _p ->> 'grade', nullif(trim(_p ->> 'story'), ''))
  returning id into _id;
  return _id;
end $$;

create or replace function public.admin_review_story(_id uuid, _approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.success_stories set status = case when _approve then 'approved' else 'rejected' end where id = _id;
end $$;

-- Admin content queue (materials, posts, stories, notes awaiting review) in one call.
create or replace function public.admin_content_queue() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else json_build_object(
    'materials', (select coalesce(json_agg(json_build_object('id', m.id, 'title', m.title, 'subject', m.subject, 'file_url', m.file_url, 'status', m.status, 'created_at', m.created_at,
                    'uploader', private.person_card(m.uploader_id)) order by m.created_at desc), '[]') from public.free_materials m where m.status = 'pending'),
    'posts', (select coalesce(json_agg(json_build_object('id', p.id, 'category', p.category, 'body', p.body, 'image_url', p.image_url, 'pinned', p.pinned, 'status', p.status,
                'created_at', p.created_at, 'author', private.person_card(p.user_id)) order by p.created_at desc), '[]') from public.community_posts p where p.status = 'pending' or p.pinned),
    'stories', (select coalesce(json_agg(json_build_object('id', s.id, 'student_name', s.student_name, 'achievement', s.achievement, 'institution', s.institution, 'story', s.story,
                  'teacher', private.person_card(s.teacher_id)) order by s.created_at desc), '[]') from public.success_stories s where s.status = 'pending')
  ) end
$$;

-- ── Referrals & ambassadors ─────────────────────────────────────────────────────────────────────────────────
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  referee_id uuid not null unique references auth.users (id) on delete cascade,
  code text,
  status text not null default 'joined' check (status in ('joined', 'qualified', 'rewarded', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.referrals enable row level security;
create policy own_or_admin on public.referrals for select to authenticated using (referrer_id = (select auth.uid()) or private.is_admin());

create table public.ambassadors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  institution text,
  status text not null default 'applied' check (status in ('applied', 'active', 'rejected')),
  tier text,
  note text,
  created_at timestamptz not null default now()
);
alter table public.ambassadors enable row level security;
create policy own_or_admin on public.ambassadors for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());

-- Everyone gets a short referral code on demand.
create or replace function public.my_referral() returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _code text;
begin
  select referral_code into _code from public.user_profiles where user_id = _me;
  if _code is null then
    _code := coalesce((select tsc_id from public.student_profiles where user_id = _me), (select tsc_id from public.teacher_profiles where user_id = _me), upper(substr(md5(_me::text), 1, 6)));
    update public.user_profiles set referral_code = _code where user_id = _me and not exists (select 1 from public.user_profiles x where x.referral_code = _code);
    select referral_code into _code from public.user_profiles where user_id = _me;
  end if;
  return json_build_object('code', _code,
    'joined', (select count(*) from public.referrals where referrer_id = _me),
    'qualified', (select count(*) from public.referrals where referrer_id = _me and status in ('qualified', 'rewarded')),
    'ambassador', (select row_to_json(a) from public.ambassadors a where a.user_id = _me),
    'reward_bdt', coalesce((select (value ->> 'reward_bdt')::int from public.platform_settings where key = 'referral'), 20));
end $$;

-- Called once after sign-up with the code remembered from /r/:code.
create or replace function public.claim_referral(_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _ref uuid;
begin
  if _me is null or _code is null then return false; end if;
  if (select created_at from auth.users where id = _me) < now() - interval '3 days' then return false; end if;  -- only new accounts
  select user_id into _ref from public.user_profiles where upper(referral_code) = upper(_code);
  if _ref is null or _ref = _me then return false; end if;
  insert into public.referrals (referrer_id, referee_id, code) values (_ref, _me, upper(_code)) on conflict (referee_id) do nothing;
  if found then perform private.notify(_ref, 'referral', 'আপনার link দিয়ে নতুন কেউ যোগ দিয়েছেন 🎉', 'Profile সম্পূর্ণ করলে আপনার reward যোগ হবে।', '{}'::jsonb); end if;
  return found;
end $$;

-- A referee who completes ≥ 80 % of their profile qualifies; the referrer then gets a voucher (amount in settings).
create or replace function private.qualify_referrals() returns int
language plpgsql security definer set search_path = '' as $$
declare _r record; _amt int := coalesce((select (value ->> 'reward_bdt')::int from public.platform_settings where key = 'referral'), 20); _n int := 0;
begin
  if not coalesce((select (value ->> 'enabled')::boolean from public.platform_settings where key = 'referral'), true) then return 0; end if;
  for _r in select f.* from public.referrals f where f.status = 'joined'
      and greatest(coalesce((select profile_completion_percentage from public.student_profiles where user_id = f.referee_id), 0),
                   coalesce((select profile_completion_percentage from public.teacher_profiles where user_id = f.referee_id), 0)) >= 80 loop
    update public.referrals set status = 'rewarded' where id = _r.id;
    insert into public.vouchers (user_id, amount_bdt, reason) values (_r.referrer_id, _amt, 'referral');
    perform private.notify(_r.referrer_id, 'referral', format('Referral reward: ৳%s ছাড় 🎁', _amt), 'আপনার আমন্ত্রিত বন্ধু profile সম্পূর্ণ করেছেন।', '{}'::jsonb);
    _n := _n + 1;
  end loop;
  return _n;
end $$;
select cron.schedule('qualify-referrals', '23 * * * *', $$select private.qualify_referrals()$$);

create or replace function public.apply_ambassador(_institution text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ambassadors (user_id, institution) values (auth.uid(), left(trim(_institution), 160))
  on conflict (user_id) do update set institution = excluded.institution, status = case when public.ambassadors.status = 'rejected' then 'applied' else public.ambassadors.status end;
end $$;

create or replace function public.admin_list_ambassadors() returns json
language sql stable security definer set search_path = '' as $$
  select case when not private.is_admin() then null else coalesce((select json_agg(json_build_object('user_id', a.user_id, 'institution', a.institution, 'status', a.status, 'tier', a.tier,
      'created_at', a.created_at, 'person', private.person_card(a.user_id), 'referrals', (select count(*) from public.referrals r where r.referrer_id = a.user_id)) order by a.created_at desc)
    from public.ambassadors a), '[]') end
$$;

create or replace function public.admin_set_ambassador(_user uuid, _status text, _tier text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  update public.ambassadors set status = _status, tier = coalesce(_tier, tier) where user_id = _user;
  perform private.notify(_user, 'referral', case _status when 'active' then 'আপনি এখন TSC Ambassador 🌟' else 'Ambassador আবেদন' end, '', '{}'::jsonb);
end $$;

update public.platform_settings set value = coalesce(value, '{}'::jsonb) || '{"reward_bdt": 20}'::jsonb where key = 'referral' and not (value ? 'reward_bdt');

-- ── Carry over the old site ─────────────────────────────────────────────────────────────────────────────────
insert into public.notes (id, code, seller_id, title, description, item_type, subject, class_level, language, pages, price_bdt, status, full_key, preview_url, cover_url,
                          byline, featured, sales_count, view_count, love_count, rating_avg, rejection_reason, approved_at, created_at, updated_at)
select l.id, l.note_code, l.seller_user_id, l.title, l.description, coalesce(nullif(l.item_type, ''), 'note'), l.subject, l.class_level, l.language, l.pages,
       coalesce(l.final_price_bdt, l.price_bdt, 0),
       case l.status when 'live' then 'live' when 'takedown' then 'takedown' when 'rejected' then 'rejected' when 'draft' then 'draft' else 'pending_review' end,
       case when l.full_pdf_path is not null then 'mynotes-full/' || l.full_pdf_path end,
       case when l.preview_pdf_path is not null then 'https://media.tscmmh.bd/mynotes-preview/' || l.preview_pdf_path end,
       l.cover_image_path, case when l.is_admin_authored::text = 'true' then coalesce(l.admin_byline, 'TSC Team') end, coalesce(l.featured::text = 'true', false),
       coalesce(l.sales_count::int, 0), coalesce(l.view_count::int, 0), coalesce(l.love_count::int, 0), l.rating_avg::numeric, l.rejection_reason, l.approved_at, l.created_at, l.updated_at
from legacy.notes_listings l where exists (select 1 from auth.users where id = l.seller_user_id) and l.note_code is not null
on conflict (id) do nothing;
select setval('public.note_code_seq', greatest(1, coalesce((select max(substring(code from 2)::int) from public.notes where code ~ '^N[0-9]+$'), 0)));

insert into public.note_purchases (id, note_id, buyer_id, amount_bdt, share_pct, seller_share_bdt, platform_share_bdt, status, download_count, paid_at, created_at)
select p.id, p.listing_id, p.buyer_user_id, p.amount_bdt::int, coalesce(p.purchase_share_pct::int, 60), coalesce(p.seller_share_bdt::int, 0), coalesce(p.platform_share_bdt::int, 0),
       case p.status when 'paid' then 'paid' when 'refunded' then 'refunded' when 'pending' then 'payment_review' else 'cancelled' end,
       case when p.downloaded_at is not null then 1 else 0 end, coalesce(p.approved_at, p.created_at), p.created_at
from legacy.notes_purchases p where exists (select 1 from public.notes n where n.id = p.listing_id) and exists (select 1 from auth.users where id = p.buyer_user_id)
on conflict do nothing;

insert into public.note_ledger (id, seller_id, entry_type, amount_bdt, purchase_id, payout_id, note, created_at)
select e.id, e.seller_user_id, case when e.entry_type in ('sale', 'payout', 'adjustment', 'refund') then e.entry_type else 'adjustment' end,
       e.amount_bdt::int, e.related_purchase_id, e.related_payout_id, coalesce(e.note, 'old site'), e.created_at
from legacy.notes_earnings_ledger e where exists (select 1 from auth.users where id = e.seller_user_id)
on conflict do nothing;

insert into public.note_payouts (id, seller_id, amount_bdt, method, recipient_number, status, admin_trx_id, admin_note, processed_at, created_at)
select p.id, p.seller_user_id, p.amount_bdt::int, coalesce(nullif(p.method, ''), 'bkash'), coalesce(p.recipient_number, '—'),
       case p.status when 'paid' then 'paid' when 'rejected' then 'rejected' else 'requested' end, p.admin_trx_id, p.admin_notes, p.processed_at, p.created_at
from legacy.notes_payout_requests p where exists (select 1 from auth.users where id = p.seller_user_id)
on conflict do nothing;

insert into public.note_reviews (id, note_id, buyer_id, rating, comment, status, created_at)
select r.id, r.listing_id, r.buyer_user_id, r.rating::int, r.comment, case when r.is_approved::text = 'false' and r.moderation_status = 'rejected' then 'rejected' else 'approved' end, r.created_at
from legacy.notes_reviews r where exists (select 1 from public.notes n where n.id = r.listing_id) and exists (select 1 from auth.users where id = r.buyer_user_id)
on conflict do nothing;

insert into public.free_materials (id, uploader_id, title, description, subject, class_level, file_url, status, rejection_reason, download_count, view_count, love_count, created_at)
select f.id, f.user_id, f.title, f.description, f.subject, f.class_level, 'https://media.tscmmh.bd/free-materials/' || f.file_url,
       case f.status when 'approved' then 'approved' when 'rejected' then 'rejected' else 'pending' end, f.rejection_reason,
       coalesce(f.download_count::int, 0), coalesce(f.view_count::int, 0), coalesce(f.love_count::int, 0), f.created_at
from legacy.free_materials f where exists (select 1 from auth.users where id = f.user_id)
on conflict do nothing;

insert into public.community_posts (id, user_id, category, body, image_url, bg_style, status, pinned, love_count, comment_count, created_at)
select p.id, p.user_id, case when p.category in ('thought', 'inspiration', 'success_story', 'experience') then p.category else 'thought' end,
       coalesce(nullif(p.content_plain, ''), '—'),
       case when p.image_url like 'http%' then 'https://media.tscmmh.bd/' || regexp_replace(p.image_url, '^.*/storage/v1/object/public/', '') else p.image_url end,
       p.bg_style, case p.status when 'approved' then 'approved' when 'rejected' then 'rejected' else 'pending' end,
       coalesce(p.is_pinned::text = 'true', false), coalesce(p.love_count::int, 0), coalesce(p.comment_count::int, 0), p.created_at
from legacy.community_posts p where exists (select 1 from auth.users where id = p.user_id)
on conflict do nothing;

insert into public.content_loves (content_type, content_id, user_id, created_at)
select 'post', l.post_id, l.user_id, l.created_at from legacy.community_post_loves l
where l.user_id is not null and exists (select 1 from auth.users where id = l.user_id) and exists (select 1 from public.community_posts p where p.id = l.post_id)
on conflict do nothing;

insert into public.success_stories (id, teacher_id, student_name, achievement, institution, subject, year, grade, story, status, created_at)
select s.id, coalesce(s.user_id, (select user_id from public.teacher_profiles t where t.id = s.teacher_id)), s.student_name, coalesce(s.achievement_type, '—'),
       s.institution_name, s.department_or_subject, s.batch_or_year, s.position_or_grade, s.teacher_note,
       case s.status when 'approved' then 'approved' when 'rejected' then 'rejected' else 'pending' end, s.created_at
from legacy.teacher_pride_stories s
where exists (select 1 from auth.users where id = coalesce(s.user_id, (select user_id from public.teacher_profiles t where t.id = s.teacher_id)))
on conflict do nothing;

insert into public.ambassadors (user_id, institution, status, tier, note, created_at)
select a.user_id, a.university_name, case a.status when 'approved' then 'active' when 'rejected' then 'rejected' else 'applied' end, a.ambassador_tier, a.admin_notes, a.applied_at
from legacy.ambassador_applications a where exists (select 1 from auth.users where id = a.user_id)
on conflict do nothing;

insert into public.referrals (referrer_id, referee_id, code, status, created_at)
select a.user_id, r.referee_id, r.referral_code, case r.status when 'accepted' then 'rewarded' when 'rejected' then 'rejected' else 'joined' end, r.created_at
from legacy.ambassador_referrals r join legacy.ambassador_applications a on a.id = r.ambassador_id
where exists (select 1 from auth.users where id = a.user_id) and exists (select 1 from auth.users where id = r.referee_id)
on conflict do nothing;

-- ── Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function private.after_note_payment(), private.qualify_referrals() from public, anon, authenticated;
revoke all on function public.toggle_love(text, uuid), public.buy_note(uuid, uuid), public.note_download_info(text), public.my_library(), public.review_note(text, int, text),
  public.submit_note(jsonb), public.seller_dashboard(), public.request_payout(int, text, text), public.admin_notes_overview(),
  public.admin_review_note(uuid, text, text, int, text, boolean, text), public.admin_process_payout(uuid, boolean, text, text), public.submit_free_material(jsonb),
  public.admin_review_material(uuid, boolean, text), public.create_post(text, text, text), public.comment_post(uuid, text), public.admin_moderate_post(uuid, text, boolean, text),
  public.admin_hide_comment(uuid), public.submit_success_story(jsonb), public.admin_review_story(uuid, boolean), public.admin_content_queue(), public.my_referral(),
  public.claim_referral(text), public.apply_ambassador(text), public.admin_list_ambassadors(), public.admin_set_ambassador(uuid, text, text) from public, anon;
grant execute on function public.toggle_love(text, uuid), public.buy_note(uuid, uuid), public.note_download_info(text), public.my_library(), public.review_note(text, int, text),
  public.submit_note(jsonb), public.seller_dashboard(), public.request_payout(int, text, text), public.admin_notes_overview(),
  public.admin_review_note(uuid, text, text, int, text, boolean, text), public.admin_process_payout(uuid, boolean, text, text), public.submit_free_material(jsonb),
  public.admin_review_material(uuid, boolean, text), public.create_post(text, text, text), public.comment_post(uuid, text), public.admin_moderate_post(uuid, text, boolean, text),
  public.admin_hide_comment(uuid), public.submit_success_story(jsonb), public.admin_review_story(uuid, boolean), public.admin_content_queue(), public.my_referral(),
  public.claim_referral(text), public.apply_ambassador(text), public.admin_list_ambassadors(), public.admin_set_ambassador(uuid, text, text) to authenticated;
revoke all on function public.list_notes(text, text, int), public.get_note(text), public.list_free_materials(text), public.count_material_download(uuid),
  public.community_feed(text, int, int), public.list_success_stories(text) from public;
grant execute on function public.list_notes(text, text, int), public.get_note(text), public.list_free_materials(text), public.count_material_download(uuid),
  public.community_feed(text, int, int), public.list_success_stories(text) to anon, authenticated;
