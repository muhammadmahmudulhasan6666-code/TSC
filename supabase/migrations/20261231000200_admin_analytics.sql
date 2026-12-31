-- Admin: two extra queues on the counters (MyNotes review, writer payouts) and an analytics read for any period.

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
    'notes_pending', (select count(*) from public.notes where status = 'pending_review'),
    'payouts_pending', (select count(*) from public.note_payouts where status = 'requested'),
    'messages_unread', (select count(*) from public.messages where not from_admin and read_at is null),
    'signups_by_day', (select coalesce(json_agg(json_build_object('day', d, 'n', n) order by d), '[]') from (
        select (created_at at time zone 'Asia/Dhaka')::date d, count(*) n from auth.users where created_at > now() - interval '30 days' group by 1) s),
    'revenue_by_service', (select coalesce(json_agg(json_build_object('service', service_code, 'bdt', bdt)), '[]') from (
        select service_code, sum(amount_bdt) bdt from public.payment_requests where status = 'approved' group by 1) r)
  ) end
$$;


create or replace function public.admin_analytics(_days int default 30) returns json
language sql stable security definer set search_path = '' as $$
  with p as (select greatest(1, least(coalesce(_days, 30), 3650)) d),
       since as (select now() - make_interval(days => (select d from p)) t)
  select case when not private.is_admin() then null else json_build_object(
    'days', (select d from p),
    'signups', (select coalesce(json_agg(json_build_object('day', day, 'students', st, 'teachers', te) order by day), '[]') from (
        select (u.created_at at time zone 'Asia/Dhaka')::date as day,
               count(*) filter (where s.user_id is not null) st, count(*) filter (where t.user_id is not null) te
        from auth.users u left join public.student_profiles s on s.user_id = u.id left join public.teacher_profiles t on t.user_id = u.id
        where u.created_at > (select t from since) group by 1) x),
    'revenue', (select coalesce(json_agg(json_build_object('day', day, 'bdt', bdt) order by day), '[]') from (
        select (reviewed_at at time zone 'Asia/Dhaka')::date as day, sum(amount_bdt) bdt from public.payment_requests
        where status = 'approved' and reviewed_at > (select t from since) group by 1) x),
    'by_service', (select coalesce(json_agg(json_build_object('service', service_code, 'bdt', bdt, 'n', n) order by bdt desc), '[]') from (
        select service_code, sum(amount_bdt) bdt, count(*) n from public.payment_requests
        where status = 'approved' and reviewed_at > (select t from since) group by 1) x),
    'payments', (select json_build_object(
        'approved', count(*) filter (where status = 'approved'), 'rejected', count(*) filter (where status = 'rejected'),
        'refunded', count(*) filter (where status in ('refunded', 'refund_due')), 'abandoned', count(*) filter (where status = 'pending' and trx_id is null))
        from public.payment_requests where created_at > (select t from since)),
    'funnel', json_build_object(
        'teachers', (select count(*) from public.teacher_profiles),
        'teachers_70', (select count(*) from public.teacher_profiles where profile_completion_percentage >= 70),
        'teachers_docs', (select count(distinct user_id) from public.verification_documents),
        'teachers_verified', (select count(*) from public.teacher_profiles where verification_status in ('verified', 'active'))),
    'top_districts', (select coalesce(json_agg(json_build_object('district', district, 'n', n) order by n desc), '[]') from (
        select district, count(*) n from public.teacher_profiles where district is not null group by 1 order by 2 desc limit 8) x),
    'demand_subjects', (select coalesce(json_agg(json_build_object('subject', subj, 'n', n) order by n desc), '[]') from (
        select subj, count(*) n from public.tuition_posts, unnest(subjects) subj where created_at > (select t from since) group by 1 order by 2 desc limit 8) x),
    'active', (select count(*) from auth.users where last_sign_in_at > (select t from since)),
    'notes_sold', (select count(*) from public.note_purchases where status = 'paid' and paid_at > (select t from since)),
    'posts', (select count(*) from public.tuition_posts where created_at > (select t from since))
  ) end
$$;
revoke all on function public.admin_analytics(int) from public, anon;
grant execute on function public.admin_analytics(int) to authenticated;
