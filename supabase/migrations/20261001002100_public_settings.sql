-- Public, non-sensitive settings (WhatsApp/email, bKash receiver, etc.) for every visitor, logged in or not.
create or replace function public.get_public_settings() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_object_agg(key, value), '{}') from public.platform_settings where is_public
$$;
revoke all on function public.get_public_settings() from public;
grant execute on function public.get_public_settings() to anon, authenticated;
