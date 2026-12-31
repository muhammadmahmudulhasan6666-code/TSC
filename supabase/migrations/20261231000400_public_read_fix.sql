-- Public read policies (prices, settings, notices, editions, reviews …) call private.is_admin(), which visitors could not execute,
-- so every signed-out read failed with 42501. The function only tells the caller whether they themselves are an admin (false when signed out).
grant execute on function private.is_admin() to anon;
