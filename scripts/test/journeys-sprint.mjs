// One Sprint from sign-up to the letter for the school: badge at once, clock on the dashboard, nobody in early, result, gift, standing.
import { begin } from "./kit.mjs";
const { b, ok, api, as, text, until, go, press, fill, shot, jump, end } = await begin(160);
const ED = "3.0", people = ["S158", "S157", "S156"], state = () => b.eval("document.querySelector('[data-sprint]')?.dataset.sprint");
await as("p0", { tsc_id: people[0] });
await go("/dashboard"); await until(/MathSprint 3\.0/); ok("before sign-up opens the dashboard says when", (await state()) === "soon", await state());
await jump("2027-01-09T05:00:00Z"); await as("p0", { tsc_id: people[0] });
ok("nobody signs up for what is not open", (await api("p0", "ms_register", { _edition: "physics-3.0", _p: { full_name: "A", tier: "mid", guardian_phone: "01712345671" } })).code === "TS423");
await go("/dashboard"); await until(/নাম লেখাও/); ok("the dashboard invites", (await state()) === "open", await state()); await shot("sprint-open");
await press(/^নাম লেখাও/); await until(/অভিভাবক/); await shot("sprint-form");
// The form itself: group, class and phone; the school is picked through the server to have a listed one.
const school = (await api("p0", "school_search", { _q: "comilla zilla school" }))[0];
for (const [i, t] of people.entries()) { if (i) await as(`p${i}`, { tsc_id: t }); await api(`p${i}`, "league_set_school", { _school: school.id }); }
await as("p0"); await go(`/mathsprint/register/${ED}`); await until(/অভিভাবক/);
await press(/SSC|মাধ্যমিক|৯ম/); await b.eval("[...document.querySelectorAll('main button')].find(e=>/^\\s*(Class 9|নবম|৯ম|Class ৯)/.test(e.innerText))?.click()");
await fill(0, "Journey Student");
await b.eval("(()=>{const e=document.querySelector('main input[inputmode=tel]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'01712345670');e.dispatchEvent(new Event('input',{bubbles:true}))})()");
await b.eval("[...document.querySelectorAll('main button')].at(-1).click()");
ok("signing up ends with the badge and the date", await until(/তুমি এখন দলে!/), await text()); await b.wait(500); await shot("sprint-in");
ok("the badge is on the profile at once", (await api("p0", "my_honours")).badges.some((x) => x.code === "ms_player" && x.ref === ED));
ok("two more classmates are asked for", /আর ২ জন সহপাঠী/.test(await text()), await text());
for (const i of [1, 2]) { const r = await api(`p${i}`, "ms_register", { _edition: ED, _p: { full_name: `Classmate ${i}`, tier: "mid", current_class: "class_9", guardian_phone: `0171234567${i}`, institution_name: school.name, school_key: school.id, school: school.id } }); ok(`classmate ${i} joins`, r.status === "registered", JSON.stringify(r)); }
await go("/dashboard"); await until(/MathSprint 3\.0/); ok("the clock runs on the dashboard", (await state()) === "waiting" && /মিনিট/.test(await text()), await text()); await shot("sprint-clock");
ok("nobody starts early", (await api("p0", "ms_start", { _edition: ED, _device: "x" })).code === "TS423");
await jump("2027-02-06T04:02:00Z"); for (const [i, t] of people.entries()) await as(`p${i}`, { tsc_id: t }); await as("p0");
await go("/dashboard"); await until(/MathSprint 3\.0/); ok("at ten the door opens", (await state()) === "live", await state()); await shot("sprint-live");
await go(`/mathsprint/exam/${ED}`); await until(/A[\s\S]*B[\s\S]*C/); await b.wait(500); await shot("sprint-exam");
const first = await api("p0", "ms_state", { _attempt: null }).catch(() => null);
ok("no answer travels with a question", !JSON.stringify(first ?? {}).includes("correct_answer"));
ok("TSCI Solve is shut during the exam", (await api("p0", "solve_home")).exam === true);
// All three hand in; the answers are known to this copy only.
const sit = async (who, right) => {
  let s = await api(who, "ms_start", { _edition: ED, _device: who }); if (s.code) return s;
  for (let i = 0; i < 12 && s.status === "in_progress"; i++) s = await api(who, "ms_answer", { _attempt: s.attempt_id, _index: s.index, _selected: "ABCDE"[i % right] });
  return s;
};
const two = [await sit("p1", 5), await sit("p2", 4)]; ok("classmates hand in", two.every((s) => s.status === "submitted"), JSON.stringify(two).slice(0, 200));
for (let i = 0; i < 12 && !/জমা হয়ে|জমা হয়েছে|ফলাফল/.test(await text()); i++) { await press(/^\s*A\s*$/, 800); await b.wait(350); }
await b.wait(500); await shot("sprint-done");
await as("admin", { role: "super_admin" }); const pub = await api("admin", "admin_ms_publish", { _edition: ED, _publish: true }); ok("the admin publishes", !pub?.code, JSON.stringify(pub));
await as("p1"); const board = await api("p1", "sprint_schools", { _edition: ED });
ok("three friends make a school", board.school[0]?.took === 3, JSON.stringify(board.school[0]));
const gift = (await Promise.all(["p0", "p1", "p2"].map((w) => api(w, "mcq_home")))).filter((h) => h.me?.premium).length, scored = (await Promise.all(["p0", "p1", "p2"].map((w) => api(w, "sprint_season")))).filter((x) => x.list[0].score > 0).length;
ok("everyone of the best three with marks has Premium", gift === scored, `${gift}/${scored}`);
await go("/champions"); await until(/Defending Champion/); await shot("champions"); ok("the champions page explains the years to come", /All-Rounder/.test(await text()));
if (board.school[0]?.rank) { await go(`/mathsprint/letter/${ED}/school/${encodeURIComponent(board.school[0].key)}`); ok("the head of the school gets a letter", await until(/মাননীয় প্রধান শিক্ষক/), await text()); await shot("sprint-letter"); }
await go("/mathsprint/season/3.0"); ok("the season counts one of four", await until(/আর ৩টা দিলেই/), await text()); await shot("sprint-season");
await go(`/mathsprint/leaderboard/${ED}`); await b.wait(800); await shot("sprint-board");
end();
