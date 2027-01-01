// Whole journeys on the local copy, with real presses in Chrome: an exam, the free limit, a quiz, and an unlock from request to the opened number.
//   node scripts/test/journeys.mjs [desk|phone]        needs a finished build; nothing leaves this computer
import { begin } from "./kit.mjs";

const { b, ok, api, as, text, until, go, press, fill, shot, end } = await begin(100);

// ── A student and three free exams ──
const S = process.env.STUDENT ?? "S158", T = process.env.TEACHER ?? "T96";
await as("student", { tsc_id: S });
const sub = await api("student", "mcq_subject", { _subject: "physics" }), exams = sub.topics.flatMap((t) => t.tests).slice(0, 4);
for (const [i, e] of exams.slice(0, 3).entries()) {
  await go(`/mcq/play/${e.id}`);
  ok(`exam ${i + 1} opens`, await press(/শুরু করো/), await text());
  ok(`exam ${i + 1} shows ten questions`, await until(/জমা দাও/) && (await b.eval("document.querySelectorAll('main [role=radiogroup]').length")) === 10, await text());
  await b.eval(`[...document.querySelectorAll('main [role=radiogroup]')].slice(0,${i ? 9 : 10}).forEach(g=>g.querySelector('[role=radio]').click())`);
  await b.wait(i ? 300 : 9000);
  await press(/^\s*জমা দাও/);
  await b.wait(700);
  ok(`exam ${i + 1} gives a result`, await until(/তোমার নম্বর[\s\S]*সঠিক/), await text());
  if (!i) await shot("exam-result");
}
await go(`/mcq/play/${exams[3].id}`);
await press(/শুরু করো/);
await b.wait(800);
ok("the fourth exam is locked and offers Premium", /Premium/i.test(await text()) && /আজ ৩টা পরীক্ষা শেষ/.test(await text()), await text());
await shot("fourth-exam");
await go("/dashboard/mcq");
ok("the diary lists them", (await api("student", "mcq_home")).me.total === 3);
await go("/dashboard/mcq?tab=wrong");
ok("the list of mistakes is filled", (await text()).length > 400);

// ── One name for quizzes: the old address leads to TSC MCQ, and the standing knows the student ──
await go("/league/play/physics"); await b.wait(600);
ok("old quiz links arrive at TSC MCQ", /\/mcq$/.test(await b.eval("location.pathname")), await b.eval("location.pathname"));
ok("the week's standing shows my place", await until(/জনের মধ্যে তুমি/), await text());
await b.eval("document.getElementById('standing')?.scrollIntoView()"); await b.wait(400); await shot("standing");

// ── Unlock: request, pay, approve, accept, number ──
await go(`/teachers/${T}`);
await press(/Unlock/);
ok("unlock leads to the payment page", await until(/bKash/) && /\/pay\//.test(await b.eval("location.pathname")), await text());
const pay = await b.eval("location.pathname.split('/').pop()");
await fill(0, "12345"); await fill(1, "AB12CD34EF");
await b.eval("document.querySelector('main form').requestSubmit()");
await b.wait(500);
ok("a wrong bKash number is refused", !(await api("student", "get_payment_request", { _id: pay }))?.trx_id);
await fill(0, "01711111111"); await fill(1, "AB12CD34EF");
await b.eval("document.querySelector('main form').requestSubmit()"); await b.wait(500);
ok("nothing is sent before the terms are accepted", !(await api("student", "get_payment_request", { _id: pay }))?.trx_id);
await shot("pay-terms");
await b.eval("document.querySelector('main form input[type=checkbox]').click()"); await b.wait(200);
await b.eval("document.querySelector('main form').requestSubmit()");
await b.wait(1200);
ok("the payment waits for the admin", (await api("student", "get_payment_request", { _id: pay }))?.trx_id === "AB12CD34EF", await text());
await shot("paid");
await as("admin", { role: "super_admin" });
await go("/admin/payments");
ok("the admin sees it", await until(/AB12CD34EF/), await text());
await b.eval(`(()=>{const c=[...document.querySelectorAll('main *')].filter(e=>e.innerText?.includes('AB12CD34EF')&&[...e.querySelectorAll('button')].some(b=>/Approve/.test(b.innerText))).pop();[...c.querySelectorAll('button')].find(b=>/Approve/.test(b.innerText)).click()})()`);
await b.wait(1200);
ok("the admin approves it", (await api("student", "get_payment_request", { _id: pay }))?.status === "approved", await text());
const before = await api("student", "my_unlocks");
ok("no number before the teacher agrees", !/01[3-9]\d{8}/.test(JSON.stringify(before).replace("01711111111", "")), JSON.stringify(before));
await as("teacher", { tsc_id: T });
await go("/dashboard/requests");
ok("the teacher accepts", await press(/Accept করুন/), await text());
await b.wait(1500);
await shot("teacher-accepted");
await as("student");
await go("/dashboard/unlocks");
ok("the student sees the number", await until(/(\+?88)?01[3-9]\d{8}|০১[৩-৯]/), await text());
await shot("number");
ok("the student was told", (await api("student", "my_notifications")).length !== 0);
end();
