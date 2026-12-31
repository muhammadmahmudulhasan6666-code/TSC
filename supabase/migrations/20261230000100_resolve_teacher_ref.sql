-- Old Lovable links pointed at /teachers/<uuid> (teacher profile id or user id) and /teachers/<vanity-slug>.
-- This resolver lets the new site send those visitors to /teachers/<TSC ID> or /p/<slug>.
-- Returns only what is already public: a verified teacher's TSC ID, or an enabled portfolio slug.
create or replace function public.resolve_teacher_ref(_ref text) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select json_build_object('tsc_id', t.tsc_id)
       from public.teacher_profiles t
      where _ref ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and (t.id = _ref::uuid or t.user_id = _ref::uuid)
        and t.verification_status in ('verified', 'active')
      limit 1),
    (select json_build_object('slug', p.vanity_slug)
       from public.teacher_portfolios p join public.teacher_profiles t on t.user_id = p.user_id
      where lower(p.vanity_slug) = lower(_ref) and p.enabled and t.verification_status in ('verified', 'active')
      limit 1)
  )
$$;
revoke all on function public.resolve_teacher_ref(text) from public;
grant execute on function public.resolve_teacher_ref(text) to anon, authenticated;

-- /teachers/<TSC ID or uuid>/portfolio on the old site → that teacher's public portfolio slug, if any.
create or replace function public.resolve_portfolio_slug(_ref text) returns text
language sql stable security definer set search_path = '' as $$
  select p.vanity_slug
    from public.teacher_portfolios p join public.teacher_profiles t on t.user_id = p.user_id
   where p.enabled and p.vanity_slug is not null and t.verification_status in ('verified', 'active')
     and (upper(t.tsc_id) = upper(_ref)
          or (_ref ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and (t.id = _ref::uuid or t.user_id = _ref::uuid)))
   limit 1
$$;
revoke all on function public.resolve_portfolio_slug(text) from public;
grant execute on function public.resolve_portfolio_slug(text) to anon, authenticated;
