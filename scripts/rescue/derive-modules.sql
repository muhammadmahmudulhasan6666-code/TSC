-- Moves newly arrived legacy.* rows into the module tables. Same statements as the migrations; every one is idempotent.

begin;

set local tsc.importing = 'on';

insert into public.saved_teachers (user_id, teacher_id, created_at)
select sp.user_id, tp.user_id, l.created_at
from legacy.saved_teachers l
join public.student_profiles sp on sp.id = l.student_id
join public.teacher_profiles tp on tp.id = l.teacher_id
on conflict do nothing;

insert into public.match_outcomes (student_id, teacher_id, student_answer, teacher_answer, final_status, admin_note, created_at)
select distinct on (sp.user_id, tp.user_id) sp.user_id, tp.user_id, l.student_response, l.teacher_response,
       case when l.admin_decision = 'match' then 'matched' when l.admin_decision = 'no_match' then 'not_matched'
            when l.student_response is not null and l.student_response = l.teacher_response then l.student_response
            when l.student_response is not null and l.teacher_response is not null then 'disputed' else 'open' end,
       case when l.admin_decision is not null then 'old site: admin decided ' || l.admin_decision end,
       l.created_at
from legacy.match_outcomes l
join public.student_profiles sp on sp.id = l.student_id
join public.teacher_profiles tp on tp.id = l.teacher_id
order by sp.user_id, tp.user_id, (l.admin_decision = 'match') desc nulls last, l.updated_at desc
on conflict do nothing;

insert into public.contact_unlocks (id, requester_id, target_id, status, paid_at, responded_at, response_note, created_at)
select distinct on (l.requester_id, l.target_id)
       l.id, l.requester_id, l.target_id, l.status::text::public.unlock_status, l.created_at, l.response_at, l.response_notes, l.created_at
from legacy.contact_unlocks l
where l.status in ('accepted', 'rejected')
  and exists (select 1 from auth.users where id = l.requester_id) and exists (select 1 from auth.users where id = l.target_id)
order by l.requester_id, l.target_id, (l.status = 'accepted') desc, l.created_at desc
on conflict do nothing;

insert into public.verification_documents (id, user_id, doc_type, file_key, file_name, status, rejection_reason, reviewed_by, reviewed_at, created_at)
select d.id, d.user_id, d.document_type::public.document_type, 'documents/' || d.document_url, d.file_name,
       coalesce(nullif(d.verification_status, ''), 'pending')::public.document_verification_status, d.rejection_reason,
       case when exists (select 1 from auth.users where id = d.verified_by) then d.verified_by end, d.verified_at, d.created_at
from legacy.documents d where exists (select 1 from auth.users where id = d.user_id)
on conflict (id) do nothing;

insert into public.profile_change_requests (id, user_id, changes, status, reviewed_by, reviewed_at, created_at)
select c.id, c.user_id, coalesce(c.change_data::jsonb, '{}'::jsonb), c.status,
       case when exists (select 1 from auth.users where id = c.reviewed_by) then c.reviewed_by end, c.reviewed_at, c.created_at
from legacy.pending_profile_changes c where exists (select 1 from auth.users where id = c.user_id) and c.status <> 'pending'
on conflict (id) do nothing;

insert into public.teacher_media (id, teacher_id, kind, url, caption, sort_order, status, love_count, reviewed_at, created_at)
select i.id, tp.user_id, 'image',
       'https://media.tscmmh.bd/' || regexp_replace(i.image_url, '^.*/storage/v1/object/public/', ''),
       i.caption, coalesce(i.sort_order::int, 0), case when i.is_approved::text = 'true' then 'approved' else 'pending' end,
       coalesce(i.love_count::int, 0), i.approved_at, i.created_at
from legacy.teaching_style_images i join public.teacher_profiles tp on tp.id = i.teacher_id
on conflict (id) do nothing;

insert into public.teacher_media (id, teacher_id, kind, url, status, love_count, reviewed_at, created_at)
select v.id, tp.user_id, 'video',
       'https://media.tscmmh.bd/' || regexp_replace(v.video_url, '^.*/storage/v1/object/public/', ''),
       case when v.is_approved::text = 'true' then 'approved' else 'pending' end, coalesce(v.love_count::int, 0), v.approved_at, v.created_at
from legacy.teacher_video_intros v join public.teacher_profiles tp on tp.id = v.teacher_id
on conflict (id) do nothing;

insert into public.messages (id, user_id, from_admin, sender_id, subject, body, read_at, created_at)
select m.id,
       case when ra.is_admin then m.receiver_id else m.sender_id end,
       ra.is_admin, m.sender_id, left(m.subject, 160), left(coalesce(nullif(m.message, ''), '—'), 5000),
       case when m.is_read::text = 'true' then m.created_at end, m.created_at
from legacy.admin_messages m
cross join lateral (select exists (select 1 from public.user_roles r where r.user_id = m.sender_id and r.role in ('admin', 'super_admin')) as is_admin) ra
where exists (select 1 from auth.users where id = m.sender_id) and exists (select 1 from auth.users where id = m.receiver_id)
on conflict (id) do nothing;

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

insert into public.ms_badges (user_id, edition, tier, rank, badge, awarded_at)
select b.user_id, b.edition, b.tier, b.rank, b.badge_type, b.awarded_at from legacy.mathsprint_badges b
where exists (select 1 from auth.users where id = b.user_id) and b.badge_type in ('gold', 'silver', 'bronze', 'cracker', 'competitor')
on conflict do nothing;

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

insert into public.profile_views (teacher_id, viewer_id, source, viewed_at)
select tp.user_id, (select id from auth.users where id = v.viewer_id), v.source, v.viewed_at
from legacy.profile_view_logs v join public.teacher_profiles tp on tp.id = v.teacher_id
where not exists (select 1 from public.profile_views x where x.teacher_id = tp.user_id and x.viewed_at = v.viewed_at);

select setval('public.note_code_seq', greatest(1, coalesce((select max(substring(code from 2)::int) from public.notes where code ~ '^N[0-9]+$'), 0)));

select private.recalc_completion(user_id) from public.teacher_profiles;
select private.recalc_completion(user_id) from public.student_profiles;

commit;

select (select count(*) from public.messages) messages,(select count(*) from public.support_requests) support,(select count(*) from public.ms_registrations) ms_regs,(select count(*) from public.ms_badges) badges,(select count(*) from public.notes) notes,(select count(*) from public.verification_documents) docs,(select count(*) from public.profile_change_requests) changes,(select count(*) from public.profile_views) views,(select count(*) from public.contact_unlocks) unlocks;
