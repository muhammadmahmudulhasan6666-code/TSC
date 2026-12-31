-- Price decided by Mahmud on 2026-12-31: Smart Match ৳250 → ৳300.
update public.service_prices set price_bdt = 300 where code = 'smart_match';

-- Boost message: several teachers can be boosted at once, so never promise the very top.
do $$ begin
  execute replace(pg_get_functiondef('private.after_boost_payment()'::regprocedure), 'search-এ সবার উপরে দেখাবে', 'মূল তালিকায় Boost ছাড়া profile-এর আগে দেখাবে');
end $$;
