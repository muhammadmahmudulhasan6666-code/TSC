-- MyNotes as a fully premium store: richer browsing (class, type, seller, sort), seller pages, and no direct
-- table reads by visitors (the private PDF key and seller id stay inside the database; pages use the RPCs below).

drop policy if exists read_live on public.notes;
create policy seller_or_admin on public.notes for select to authenticated using (seller_id = (select auth.uid()) or private.is_admin());

drop function if exists public.list_notes(text, text, int);
create or replace function public.list_notes(
  _q text default null, _subject text default null, _class text default null, _type text default null,
  _seller text default null, _sort text default 'popular', _limit int default 60
) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x), '[]') from (
    select n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.language, n.pages, n.price_bdt,
           n.preview_url, n.cover_url, n.sales_count, n.love_count, n.rating_avg, n.featured, n.created_at,
           coalesce(n.byline, coalesce(t.full_name, s.full_name)) as seller_name,
           case when n.byline is null then coalesce(t.tsc_id, s.tsc_id) end as seller_tsc_id,
           exists (select 1 from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid() and p.status = 'paid') as owned
      from public.notes n
      left join public.teacher_profiles t on t.user_id = n.seller_id
      left join public.student_profiles s on s.user_id = n.seller_id
     where n.status = 'live'
       and (_q is null or _q = '' or concat_ws(' ', n.title, n.description, n.subject, n.class_level, n.code) ilike '%' || _q || '%')
       and (_subject is null or n.subject = _subject)
       and (_class is null or n.class_level = _class)
       and (_type is null or n.item_type = _type)
       and (_seller is null or (n.byline is null and upper(coalesce(t.tsc_id, s.tsc_id)) = upper(_seller)))
     order by
       case when _sort = 'popular' then n.featured end desc nulls last,
       case when _sort = 'popular' then n.sales_count end desc nulls last,
       case when _sort = 'rating' then coalesce(n.rating_avg, 0) end desc nulls last,
       case when _sort = 'price_low' then n.price_bdt end asc nulls last,
       case when _sort = 'price_high' then n.price_bdt end desc nulls last,
       n.created_at desc
     limit least(greatest(_limit, 1), 100)
  ) x
$$;

-- Filter chips: the subjects, classes and types that actually have live notes, with counts.
create or replace function public.note_facets() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'subjects', (select coalesce(json_agg(json_build_object('v', v, 'n', c) order by c desc), '[]') from (select subject v, count(*) c from public.notes where status = 'live' and subject is not null group by subject) a),
    'classes', (select coalesce(json_agg(json_build_object('v', v, 'n', c) order by c desc), '[]') from (select class_level v, count(*) c from public.notes where status = 'live' and class_level is not null group by class_level) b),
    'types', (select coalesce(json_agg(json_build_object('v', v, 'n', c) order by c desc), '[]') from (select item_type v, count(*) c from public.notes where status = 'live' group by item_type) c)
  )
$$;

-- Seller header for /mynotes/seller/<TSC ID>: public name, institution and totals only.
create or replace function public.note_seller(_tsc_id text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('tsc_id', coalesce(t.tsc_id, s.tsc_id), 'name', coalesce(t.full_name, s.full_name),
           'photo_url', t.profile_photo_url, 'institution', coalesce(t.university_name, s.institution_name),
           'notes', (select count(*) from public.notes n where n.seller_id = u.id and n.status = 'live' and n.byline is null),
           'sales', (select coalesce(sum(n.sales_count), 0) from public.notes n where n.seller_id = u.id and n.status = 'live' and n.byline is null))
    from auth.users u
    left join public.teacher_profiles t on t.user_id = u.id
    left join public.student_profiles s on s.user_id = u.id
   where upper(coalesce(t.tsc_id, s.tsc_id)) = upper(_tsc_id)
     and exists (select 1 from public.notes n where n.seller_id = u.id and n.status = 'live' and n.byline is null)
$$;

revoke all on function public.list_notes(text, text, text, text, text, text, int), public.note_facets(), public.note_seller(text) from public;
grant execute on function public.list_notes(text, text, text, text, text, text, int), public.note_facets(), public.note_seller(text) to anon, authenticated;

-- Note page: same as before, plus the seller's TSC ID (for the seller-page link) unless a byline replaces the name.
create or replace function public.get_note(_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('note', x, 'reviews', (select coalesce(json_agg(json_build_object('rating', r.rating, 'comment', r.comment, 'created_at', r.created_at,
             'name', split_part(coalesce((select full_name from public.student_profiles where user_id = r.buyer_id), 'TSC'), ' ', 1)) order by r.created_at desc), '[]')
           from public.note_reviews r where r.note_id = x.id and r.status = 'approved'))
  from (select n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.language, n.pages, n.price_bdt, n.preview_url, n.cover_url,
               n.sales_count, n.love_count, n.rating_avg, n.status, n.created_at,
               coalesce(n.byline, coalesce(t.full_name, s.full_name)) as seller_name,
               case when n.byline is null then coalesce(t.tsc_id, s.tsc_id) end as seller_tsc_id,
               (select p.status from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid()) as my_purchase,
               (select p.payment_request_id from public.note_purchases p where p.note_id = n.id and p.buyer_id = auth.uid()) as my_payment_request,
               n.seller_id = auth.uid() as is_mine
        from public.notes n
        left join public.teacher_profiles t on t.user_id = n.seller_id
        left join public.student_profiles s on s.user_id = n.seller_id
        where upper(n.code) = upper(_code) and (n.status = 'live' or n.seller_id = auth.uid() or private.is_admin())) x
$$;
