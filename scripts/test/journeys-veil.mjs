// A visitor sees what is free, out of focus, and nothing of it reaches the browser; a login brings it into focus.
//   node scripts/test/journeys-veil.mjs [desk|phone]
import { begin } from "./kit.mjs";

const { b, B, ok, api, as, cookies, text, until, go, press, fill, shot, end } = await begin(140);
const LEAK = /free-materials\/|note-previews|mynotes-preview|i\.ytimg\.com|youtube/;
const html = () => b.eval("document.querySelector('main').innerHTML");
const wide = () => b.eval("document.documentElement.scrollWidth-innerWidth");
const calm = async (name) => { ok(`${name}: nothing sticks out of the screen`, (await wide()) <= 1, await wide()); await shot(`veil-${name}`); };

// The server, asked directly, as someone would who takes the blur off.
const sent = {};
for (const [fn, a] of [["list_free_materials"], ["list_notes"], ["list_tutorials"], ["community_feed"], ["mcq_index"], ["companions"]]) sent[fn] = await api("nobody", fn, a ?? {});
ok("no address of a free file is sent to a visitor", !/"(file_url|preview_url|video_id)":"/.test(JSON.stringify(sent)), JSON.stringify(sent).match(/"(file_url|preview_url|video_id)":"[^"]*/)?.[0]);
ok("and no more than three posts, without comments", sent.community_feed.length <= 3 && sent.community_feed.every((p) => !p.comments.length));
ok("a free book is refused without a login", (await fetch(`${B}/api/file?key=companions/math-mid-free.pdf`)).status >= 400);
const test = sent.mcq_index.find((r) => r.kind === "set");
const first = (await api("nobody", "mcq_subject", { _subject: test.subject })).topics[0].tests[0].id;
ok("an exam is refused without a login", !!(await api("nobody", "mcq_start", { _test: first })).code);

await go(`/mcq/play/${first}`);
ok("an exam is shown blurred, not closed", await until(/Login করে খুলুন/) && /^\/mcq\/play/.test(await b.eval("location.pathname")), await text());
ok("and only stand-ins lie under the blur", (await b.eval("document.querySelector('main [inert]').innerText.trim()")) === "");
await calm("exam");
await go("/solve"); await b.eval("document.querySelector('main').scrollIntoView()"); ok("so is the solver", await until(/Login করে খুলুন/), await text());
await go("/free-materials"); ok("free materials are listed, with a way in", await until(/Login করে পড়ুন/), await text());
ok("without their address", !LEAK.test(await html()));
await calm("materials");
await go("/companions"); ok("Companions offer the free part after a login", await until(/Login করে free নিন/), await text());
await calm("companions");
await go("/alap-salap"); ok("Alap-Salap shows a little and blurs the rest", await until(/আরও অনেক কথা/), await text());
await calm("talk");
const samples = (await Promise.all(sent.list_notes.map((n) => api("nobody", "get_note", { _code: n.code })))).map((r) => r.note).filter((n) => n?.has_preview);
ok("there are notes with sample pages to try", samples.length > 0, JSON.stringify(sent.list_notes[0]));
await go(`/mynotes/${samples[0]?.code}`);
ok("a note shows its sample pages blurred", (await until(/নমুনা পাতাগুলো দেখে নিন|পুরো নোটটা free/)) && !LEAK.test(await html()), await text());
await calm("note");

// From the blur to an account, and back to the very same exam.
await go(`/mcq/play/${first}`); await until(/Login করে খুলুন/);
await press(/Free account খুলুন/);
await until(/Account|অ্যাকাউন্ট/);
ok("the sign-up page remembers where they came from", /next=.*mcq/.test(decodeURIComponent(await b.eval("location.search"))), await b.eval("location.href"));
const made = await fetch(`${B}/api/auth/signup`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "veil@example.test", password: "Journey#2027pass", full_name: "Veil Tester", role: "student" }) });
cookies.me = made.headers.get("set-cookie")?.split(";")[0];
ok("an account is made", !!cookies.me, made.status);
await as("me");
await go(`/register?next=${encodeURIComponent(`/mcq/play/${first}`)}`);
ok("and they are back at the exam, in focus", await until(/প্রস্তুত\?/), await text());
await go("/free-materials"); ok("free materials open", await until(/পড়ুন|খুলুন|Download|ডাউনলোড/) && !/Login করে পড়ুন/.test(await text()), await text());
await go("/companions"); ok("the free part of a book is there", await until(/free/i) && (await b.eval("!!document.querySelector('a[href*=\"companions/\"][href*=\"-free.pdf\"]')")));
ok("and opens", (await fetch(`${B}/api/file?key=companions/math-mid-free.pdf`, { headers: { cookie: cookies.me } })).status === 200);
ok("but the paid book does not", (await fetch(`${B}/api/file?key=companions/math-mid.pdf`, { headers: { cookie: cookies.me } })).status >= 400);
await shot("veil-open");
end();
