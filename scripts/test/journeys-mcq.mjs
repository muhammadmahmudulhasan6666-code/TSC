// A student searches for the exams they want, takes the free ones of the day, and is stopped at the next.
//   node scripts/test/journeys-mcq.mjs [desk|phone]
import { begin } from "./kit.mjs";

const { b, ok, api, as, cookies, text, until, go, press, shot, settle, end } = await begin(130);
const type = async (v) => { await b.eval(`(()=>{const e=document.querySelector('#find input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`); await b.wait(350); };
const rows = () => b.eval("[...document.querySelectorAll('#find li>div>button, #find li button[aria-expanded]')].map(e=>e.innerText.split('\\n')[0])");
const path = () => b.eval("location.pathname+location.search");
await go("/mcq");
ok("the search is there for a visitor", await until(/তুমিই বাছো/) && await until(/টা পরীক্ষা পাওয়া গেছে/), await text());
await type("জগন্নাথ ২০১৭");
const jnu = await rows();
ok("university and year are found in Bangla", jnu.length > 0 && jnu.every((t) => /জগন্নাথ/.test(t) && /২০১৭/.test(t)), jnu.join(" | "));
await type("jnu 2017"); ok("and in English letters", (await rows()).join() === jnu.join(), (await rows()).join(" | "));
await type("zzzz"); ok("nothing found says so", /পাওয়া যায়নি/.test(await text()));
await type("");
await press(/^Board প্রশ্ন/); await b.wait(300); ok("board questions are honest about being on the way", /Board-এর প্রশ্ন যাচাই/.test(await text()) || (await rows()).length > 0);
await press(/^University past paper/); await b.wait(300);
await b.eval("(()=>{const e=[...document.querySelectorAll('#find select')].find(e=>[...e.options].some(o=>o.text==='বাংলা'));const v=[...e.options].find(o=>o.text==='বাংলা').value;Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('change',{bubbles:true}))})()");
await b.wait(300);
ok("past papers can be taken by subject", (await rows()).length > 0);
await shot("mcq-find");
const list = (await api("nobody", "mcq_index"));
ok("the list holds no question or answer", Array.isArray(list) && !/"(q|answer|paper|options)"/.test(JSON.stringify(list)));

// A fresh student, so today's count starts at none.
const made = await fetch(`${await b.eval("location.origin")}/api/auth/signup`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "mcq@example.test", password: "Journey#2027pass", full_name: "Mcq Student", role: "student" }) });
cookies.me = made.headers.get("set-cookie").split(";")[0];
await as("me");
await go("/mcq");
await until(/টা পরীক্ষা পাওয়া গেছে/);
await press(/^Topic ধরে/); await b.wait(300);
const want = ["ধারা", "ভেক্টর", "রাসায়নিক বন্ধন"], took = [];
for (const w of want) {
  await go("/mcq"); await until(/টা পরীক্ষা পাওয়া গেছে/);
  await type(w);
  await b.eval("document.querySelector('#find li button[aria-expanded]').click()");
  for (let i = 0; i < 20 && !(await b.eval("!!document.querySelector('#find li a[href*=\"/mcq/play/\"]')")); i++) await b.wait(200);
  if (w === want[0]) await shot("mcq-open");
  await b.eval("document.querySelector('#find li a[href*=\"/mcq/play/\"]').click()");
  await until(/প্রস্তুত\?/);
  await press(/^শুরু করো$/);
  ok(`"${w}": the chosen exam opens with ten questions`, await until(/১০টার মধ্যে ০টা/), await text());
  const s = await api("me", "mcq_start", { _test: (await path()).split("/").pop().split("?")[0] });
  ok("no answer is sent while it is open", s.questions.length === 10 && !/"(answer|explain)"/.test(JSON.stringify(s)));
  took.push(s.test);
  await api("me", "mcq_submit", { _id: s.id, _value: Array(10).fill(0) });
}
ok("three different exams of their own choice", new Set(took).size === 3);
await go("/mcq"); await until(/টা পরীক্ষা পাওয়া গেছে/);
ok("the page says today's are done", /আজকের ৩টা free পরীক্ষা দেওয়া হয়ে গেছে/.test(await text()), await text());
await type("রাসায়নিক বন্ধন");
await b.eval("document.querySelector('#find li button[aria-expanded]').click()");
for (let i = 0; i < 20 && !(await b.eval("!!document.querySelector('#find li a[href*=\"premium\"]')")); i++) await b.wait(200);
await shot("mcq-locked");
const fourth = await b.eval("new URL(document.querySelector('#find li a[href*=\"premium\"]').href).searchParams.get('want')");
await b.eval("document.querySelector('#find li a[href*=\"premium\"]')?.click()");
ok("the fourth leads to the Premium page", await until(/আজ ৩টা পরীক্ষা শেষ/) && /^\/mcq\/premium/.test(await path()), await text());
await shot("mcq-premium");
ok("which is honest: tomorrow is free again, nothing renews", /কাল আবার ৩টা/.test(await text()) && /নিজে থেকে টাকা কাটে না/.test(await text()));
ok("the server refuses it too", (await api("me", "mcq_start", { _test: fourth })).code === "TS429");
await go(`/mcq/play/${fourth}`); await until(/প্রস্তুত\?/); await press(/^শুরু করো$/);
ok("a link straight to it ends there as well", await until(/আজ ৩টা পরীক্ষা শেষ/), await text());
ok("premium shows four plans and the 6 am clock", (await b.eval("document.querySelectorAll('[role=radio]').length")) >= 4 && /সকাল ৬টায় আবার/.test(await text()) && /৳৭৯০/.test(await text()), (await text()).slice(0, 500));
await press(/^৩ মাস/); await b.wait(200);
await press(/৩ মাস নাও, ৳২৪০/);
ok("Premium is paid and approved", await settle("me", "MC12CD34EF"), await text());
await go(`/mcq/premium?want=${fourth}`);
ok("and the page offers the exam they wanted", await until(/Premium চালু/) && (await b.eval(`!!document.querySelector('main a[href$="/mcq/play/${fourth}"]')`)), await text());
ok("which now opens", (await api("me", "mcq_start", { _test: fourth })).questions?.length === 10);
end();
