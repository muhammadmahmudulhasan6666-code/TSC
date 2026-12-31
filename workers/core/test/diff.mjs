// Compares every read function of the new core with the same function on Supabase, for several real users. Read-only.
import fs from "node:fs";
import { openCore } from "./load.mjs";
import { call } from "../app.ts";
const REF = "ijfjncsdkhnqpjdgjupo";
const token = fs.readFileSync(".env.local", "utf8").match(/^TSC_SUPABASE_TOKEN=(.+)$/m)[1].trim();
/** Runs in a read-only transaction, like scripts/d1/export.mjs. */
const sql = async (s) => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ query: `set default_transaction_read_only = on; begin read only; ${s}` }) });
  if (!r.ok) throw new Error((await r.text()).slice(0, 400));
  return r.json();
};
const { db, tx } = openCore();
const v = (q, ...p) => db.val(q, ...p), many = (q) => db.all(q).map((r) => Object.values(r)[0]);
const admin = v("SELECT user_id FROM user_roles WHERE role = 'super_admin' LIMIT 1");
const users = {
  anon: null, admin,
  teacher: v("SELECT target_id FROM contact_unlocks WHERE target_id IN (SELECT user_id FROM teacher_profiles) LIMIT 1") ?? v("SELECT user_id FROM teacher_profiles WHERE verification_status = 'verified' LIMIT 1"),
  teacher2: v("SELECT user_id FROM teacher_profiles WHERE verification_status IN ('verified','active') ORDER BY profile_completion_percentage DESC LIMIT 1"),
  student: v("SELECT requester_id FROM contact_unlocks LIMIT 1"),
  poster: v("SELECT author_id FROM tuition_posts LIMIT 1"),
  ms: v("SELECT user_id FROM ms_registrations LIMIT 1"),
  seller: v("SELECT seller_id FROM notes WHERE seller_id IS NOT NULL LIMIT 1"),
};
const tids = many("SELECT tsc_id FROM teacher_profiles WHERE verification_status IN ('verified','active') ORDER BY tsc_id LIMIT 6");
const code = v("SELECT code FROM ms_editions ORDER BY exam_at LIMIT 1"), noteCodes = many("SELECT code FROM notes LIMIT 4"), post = v("SELECT id FROM tuition_posts LIMIT 1");
const S = { all: ["anon", "student", "teacher", "admin"], in: ["student", "teacher", "teacher2", "poster", "ms", "seller", "admin"], ad: ["admin", "student"] };
const T = [
  ["anon", "get_home_stats"], ["anon", "get_teacher_filters"], ["anon", "list_public_teacher_ids"], ["anon", "list_portfolio_slugs"], ["all", "portfolio_offer"], ["anon", "get_public_settings"],
  ["anon", "search_teachers", {}], ["anon", "search_teachers", { _sort: "rating" }], ["anon", "search_teachers", { _sort: "price" }], ["anon", "search_teachers", { _sort: "newest", _limit: 48 }], ["anon", "search_teachers", { _q: "cuet" }],
  ["anon", "search_teachers", { _gender: "female", _mode: "online" }], ["anon", "search_teachers", { _q: "phy", _max_monthly: 6000 }], ["anon", "search_teachers", { _institution: "DU" }], ["anon", "search_teachers", { _district: "chattogram", _offset: 5 }],
  ...tids.flatMap((t) => [["anon", "get_public_teacher", { _tsc_id: t }], ["anon", "get_teacher_reviews", { _tsc_id: t }], ["all", "get_teacher_extras", { _tsc_id: t }], ["anon", "resolve_teacher_ref", { _ref: t }]]),
  ["all", "list_tuition_posts", {}], ["all", "note_facets"], ["all", "list_notes", {}], ...noteCodes.map((n) => ["all", "get_note", { _code: n }]), ["all", "ms_overview"], ["all", "ms_leaderboard", { _edition: code, _tier: "junior" }], ["all", "ms_leaderboard", { _edition: code, _tier: "senior" }],
  ["all", "list_free_materials", {}], ["all", "community_feed", {}], ["all", "list_success_stories"],
  ["in", "my_unlocks"], ["in", "incoming_unlock_requests"], ["in", "my_payments"], ["in", "get_my_profile"], ["in", "my_dashboard"], ["in", "my_messages"], ["in", "my_referral"], ["in", "my_library"], ["in", "seller_dashboard"], ["in", "my_trials"], ["in", "my_tuition_posts"],
  ["in", "my_smart_matches"], ["in", "get_my_portfolio"], ["in", "my_saved_teachers"],
  ["ad", "admin_kpis"], ["ad", "admin_analytics", { _days: 30 }], ["ad", "admin_analytics", { _days: 365 }], ["ad", "admin_list_payments", { _status: "all" }], ["ad", "admin_payment_counts"], ["ad", "admin_unlock_reports"], ["ad", "admin_search_users", {}], ["ad", "admin_search_users", { _q: "rah", _role: "teacher" }],
  ["ad", "admin_list_verification", { _status: "all" }], ["ad", "admin_list_verification", {}], ["ad", "admin_list_change_requests", { _status: "all" }], ["ad", "admin_list_media", { _status: "all" }], ["ad", "admin_ms_dashboard", { _edition: code }],
  ...Object.values(users).filter(Boolean).map((u) => ["ad", "admin_user_detail", { _user: u }]), ["ad", "admin_audit_log", {}], ["ad", "admin_message_threads"], ["ad", "admin_list_posts", { _status: "all" }], ["ad", "admin_list_matches", { _status: "all" }],
];
const fns = Object.fromEntries((await sql("select p.proname n, coalesce(p.proargnames[1:p.pronargs], '{}') a, (select json_agg(format_type(t, null)) from unnest(p.proargtypes) t) ty from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'")).map((r) => [r.n, r]));
const lit = (x) => (x === null ? "null" : typeof x === "number" || typeof x === "boolean" ? String(x) : `'${String(typeof x === "object" ? JSON.stringify(x) : x).replace(/'/g, "''")}'`);
const cases = [], skipped = new Set();
for (const [who, fn, a = {}] of T) {
  if (!fns[fn]) { skipped.add(fn); continue; }
  for (const u of S[who] ?? [who]) if (u === "anon" || users[u]) cases.push({ u, fn, a });
}
const norm = (x) => {
  if (typeof x === "string" && /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(x)) return new Date(x).toISOString();
  if (x === "infinity") return "9999-12-31T23:59:59.999Z";
  if (Array.isArray(x)) return x.map(norm);
  if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map((k) => [k, norm(x[k])]));
  return x;
};
const at = new Date();
const want = [];
for (let i = 0; i < cases.length; i += 12) {
  const parts = cases.slice(i, i + 12).map(({ u, fn, a }) => {
    const args = Object.entries(a).map(([k, x]) => `${k} => ${lit(x)}`).join(", ");
    return `set_config('request.jwt.claims', ${lit(users[u] ? JSON.stringify({ sub: users[u], role: "authenticated" }) : "{}")}, true), to_json(public.${fn}(${args}))`;
  });
  const run = async (x) => (await sql(`select json_build_array(${x.join(", ")}) r`))[0].r.filter((_, j) => j % 2);
  await run(parts).then((r) => want.push(...r)).catch(async () => {
    for (const x of parts) want.push(...(await run([x]).catch((e) => [{ ERROR: e.message }])));
  });
}
const first = (a, b, p = "") => {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = first(a[k], b[k], `${p}.${k}`); if (d) return d; }
  return `${p}: supabase=${JSON.stringify(a)?.slice(0, 160)} core=${JSON.stringify(b)?.slice(0, 160)}`;
};
let ok = 0;
cases.forEach(({ u, fn, a }, i) => {
  let got;
  tx.at = +at;
  try { got = tx(users[u], (c) => call(c, fn, a)); } catch (e) { got = { ERROR: `${e.code ?? ""} ${e.message}` }; }
  const d = first(norm(want[i]), norm(JSON.parse(JSON.stringify(got ?? null))));
  if (d) console.log(`DIFF ${u} ${fn} ${JSON.stringify(a)}  ${d}`); else ok++;
});
console.log(`${ok}/${cases.length} identical; not on Supabase: ${[...skipped]}`);
