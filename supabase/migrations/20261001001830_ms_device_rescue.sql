-- After an admin device reset, the next device that opens the exam claims it.
create or replace function public.ms_start(_edition text, _device text) returns json
language plpgsql security definer set search_path = '' as $$
declare _me uuid := auth.uid(); _e public.ms_editions; _r public.ms_registrations; _at public.ms_attempts; _paper uuid[];
begin
  select * into _e from public.ms_editions where code = _edition;
  select * into _r from public.ms_registrations where edition = _edition and user_id = _me and status = 'registered';
  if not found then raise exception 'not registered' using errcode = 'TS403'; end if;
  select * into _at from public.ms_attempts where edition = _edition and user_id = _me;
  if found then
    if _at.status = 'in_progress' and _at.device_id is null then
      update public.ms_attempts set device_id = _device where id = _at.id;  -- admin rescue: the new device takes over
    elsif _at.status = 'in_progress' and _at.device_id <> _device then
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

