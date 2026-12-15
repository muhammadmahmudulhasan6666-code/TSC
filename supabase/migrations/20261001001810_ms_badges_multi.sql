-- A student can hold several badges in one edition (e.g. gold + competitor): key on (user, edition, badge).
alter table public.ms_badges drop constraint ms_badges_user_id_edition_key;
alter table public.ms_badges add constraint ms_badges_user_edition_badge_key unique (user_id, edition, badge);

insert into public.ms_badges (user_id, edition, tier, rank, badge, awarded_at)
select b.user_id, b.edition, b.tier, b.rank, b.badge_type, b.awarded_at from legacy.mathsprint_badges b
where exists (select 1 from auth.users where id = b.user_id) and b.badge_type in ('gold', 'silver', 'bronze', 'cracker', 'competitor')
on conflict do nothing;

create or replace function public.admin_ms_publish(_edition text) returns int
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'admin only'; end if;
  perform private.ms_finish(id, 'auto_submitted') from public.ms_attempts where edition = _edition and status = 'in_progress';
  with ranked as (
    select id, rank() over (partition by tier order by score desc, total_ms) rk from public.ms_attempts
    where edition = _edition and status in ('submitted', 'auto_submitted') and not flagged)
  update public.ms_attempts a set rank = r.rk from ranked r where a.id = r.id;
  delete from public.ms_badges where edition = _edition and badge in ('gold', 'silver', 'bronze', 'competitor');
  insert into public.ms_badges (user_id, edition, tier, rank, badge)
  select user_id, edition, tier, rank, 'competitor' from public.ms_attempts where edition = _edition and rank is not null
  union all
  select user_id, edition, tier, rank, case rank when 1 then 'gold' when 2 then 'silver' else 'bronze' end
  from public.ms_attempts where edition = _edition and rank between 1 and 3
  on conflict do nothing;
  update public.ms_editions set results_published = true, results_published_at = now() where code = _edition;
  perform private.notify(a.user_id, 'mathsprint', 'MathSprint ফলাফল প্রকাশিত 🏆', format('আপনার স্কোর %s/%s — rank আর certificate দেখুন।', a.score, cardinality(a.paper)),
    jsonb_build_object('edition', _edition)) from public.ms_attempts a where a.edition = _edition and a.status <> 'void';
  perform public.log_admin_action('ms_results_published', 'ms_editions', null, jsonb_build_object('edition', _edition));
  return (select count(*) from public.ms_attempts where edition = _edition and rank is not null);
end $$;

-- Badge shown on boards/certificates: the best one.
create or replace function private.ms_best_badge(_user uuid, _edition text) returns text
language sql stable security definer set search_path = '' as $$
  select badge from public.ms_badges where user_id = _user and edition = _edition
  order by array_position(array['gold', 'silver', 'bronze', 'cracker', 'competitor'], badge) limit 1
$$;
