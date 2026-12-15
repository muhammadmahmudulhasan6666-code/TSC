-- Leaderboard/certificate show the best badge (a student may hold several in one edition).
create or replace function public.ms_leaderboard(_edition text, _tier text) returns json
language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from public.ms_editions where code = _edition and results_published) and not private.is_admin() then '[]'::json
  else coalesce((select json_agg(x order by x.rank nulls last, x.score desc, x.total_ms) from (
    select a.rank, a.score, cardinality(a.paper) as total, a.total_ms,
           split_part(coalesce(r.full_name, 'TSC'), ' ', 1) || ' ' || left(split_part(coalesce(r.full_name, ''), ' ', 2), 1) as name,
           r.institution_name, private.ms_best_badge(a.user_id, a.edition) as badge
    from public.ms_attempts a left join public.ms_registrations r on r.id = a.registration_id
    where a.edition = _edition and a.tier = _tier and a.status in ('submitted', 'auto_submitted') and not a.flagged
    order by a.score desc, a.total_ms limit 100) x), '[]') end
$$;

-- Certificate data (owner, or anyone with the attempt id for verification).
create or replace function public.ms_certificate(_attempt uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', a.id, 'name', r.full_name, 'institution', r.institution_name, 'class', r.current_class, 'tier', a.tier,
    'edition', e.label, 'exam_at', e.exam_at, 'score', a.score, 'total', cardinality(a.paper), 'rank', a.rank,
    'badge', private.ms_best_badge(a.user_id, a.edition), 'tsc_id',
    (select tsc_id from public.student_profiles where user_id = a.user_id))
  from public.ms_attempts a join public.ms_editions e on e.code = a.edition left join public.ms_registrations r on r.id = a.registration_id
  where a.id = _attempt and e.results_published and a.status in ('submitted', 'auto_submitted') and not a.flagged
$$;

revoke all on function private.ms_best_badge(uuid, text) from public, anon, authenticated;
