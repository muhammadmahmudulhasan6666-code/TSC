// Journeys on the local copy: a trial and a review, Smart Match, a recorded course, and a Sprint from registration to the certificate.
//   node scripts/test/journeys-class.mjs [desk|phone]
import fs from "node:fs";
import { begin } from "./kit.mjs";

const { b, B, ok, api, as, cookies, text, until, go, press, fill, shot, jump, settle, end } = await begin(120);
const S = process.env.STUDENT ?? "S158", T = process.env.TEACHER ?? "T96", at = () => b.eval("location.pathname");
const good = (r) => !r?.code;

// ── Unlock by the same steps as journeys.mjs, in short, then a trial ──
await as("student", { tsc_id: S });
await go(`/trial/${T}`);
ok("a trial needs the teacher's number first", await until(/যোগাযোগ/), await text());
await go(`/teachers/${T}`);
await press(/Unlock/);
await until(/bKash/);
ok("unlock is paid", await settle("student", "TR12CD34EF"), await text());
await as("teacher", { tsc_id: T });
const un = await api("teacher", "incoming_unlocks");
await go("/dashboard/requests"); await press(/Accept করুন/); await b.wait(900);
await as("student");
await go(`/trial/${T}`);
await until(/কোন দিন/);
const chip = (label, i) => b.eval(`(()=>{const f=[...document.querySelectorAll('main *')].filter(e=>e.children.length&&(e.innerText||'').trim().startsWith(${JSON.stringify(label)})&&e.querySelectorAll('button').length).pop();const x=f&&[...f.querySelectorAll('button')].slice(${i})[0];x?.click();return !!x})()`);
for (const [l, i] of [["কোন subject?", 0], ["কীভাবে?", 0], ["কোন দিন?", 2], ["কখন শুরু?", 3]]) { ok(`trial: ${l}`, await chip(l, i)); await b.wait(250); }
await shot("trial-form");
await press(/Request পাঠান/);
ok("the trial is asked for", await until(/Request পাঠানো হয়েছে/), await text());
await as("teacher");
await go("/dashboard/trials");
ok("the teacher accepts it", await press(/^\s*Accept/) && (await b.wait(800), (await api("teacher", "my_trials"))[0].status === "accepted"), await text());
const day = (n) => new Date(Date.now() + n * 864e5).toISOString();
await jump(day(4));
await fetch(`${B}/api/dev/jobs`);
await as("student", { tsc_id: S });
await go("/dashboard/trials");
ok("after the hour both are asked", await press(/হ্যাঁ, হয়েছে/), await text());
await b.wait(700);
await as("teacher", { tsc_id: T });
await go("/dashboard/trials"); await press(/হ্যাঁ, হয়েছে/); await b.wait(800);
await as("student");
await go("/dashboard/trials");
ok("the trial is complete", (await api("student", "my_trials"))[0].status === "completed", await text());
await press(/review|মতামত/i);
await until(/Teacher|শিক্ষক|মতামত/); await b.wait(700);
for (let g = 0; g < 4; g++) await b.eval(`[...document.querySelectorAll('main [role=radiogroup]')][${g}]?.querySelectorAll('[role=radio]')[4].click()`);
await shot("review-form");
await b.eval("[...document.querySelectorAll('main button')].filter(e=>!e.disabled&&e.innerText.trim()).pop().click()"); await b.wait(900);
await as("admin", { role: "super_admin" });
const rev = (await api("admin", "admin_list_reviews", { _status: "pending" }));
ok("the review reaches the admin", rev.some((r) => r.rating === 5), await text());

// ── Smart Match ──
await as("student");
await go("/smart-match/new");
await b.eval(`localStorage.setItem('tsc-match-draft', JSON.stringify({curriculum:'bangla_version',level:'class_9',subjects:['math','physics'],mode:'online',district:'dhaka',thana:'',days:['sat','mon'],time_slot:'evening',budget_min:4000,budget_max:6000,negotiable:true,teacher_gender:'any',preferred_institutions:[],goals:[],learning_styles:[],teacher_qualities:[]}))`);
await go("/smart-match/new");
for (let i = 0; i < 5; i++) { await press(/পরের|Next|এগিয়ে/); await b.wait(700); }
await shot("match-last");
await press(/Payment|দিয়ে|৳/); await b.wait(900);
ok("Smart Match leads to payment", /\/pay\//.test(await at()), await text());
ok("Smart Match is paid", await settle("student", "SM12CD34EF"), await text());
await as("admin");
await go("/admin/matches");
ok("the admin sees the request", await until(/Class 9|৯ম|নবম|৯/), await text());
const m = (await api("admin", "admin_list_matches", { _status: "open" })).at(-1);
ok("the admin assigns a teacher", good(await api("admin", "admin_assign_match", { _match: m.id, _teacher_tsc: T })));
await as("student");
await go("/dashboard/matches");
ok("the student sees the teacher and the number", await until(/01[3-9]\d{8}|০১[৩-৯]/), await text());
await shot("match-done");

// ── A recorded course ──
const pdf = `${process.env.TEMP}/walk/journeys/lesson.pdf`;
fs.writeFileSync(pdf, "%PDF-1.4\n%%EOF");
const up = await (await fetch(`${B}/api/upload?kind=note`, { method: "POST", headers: { "content-type": "application/pdf", cookie: cookies.teacher }, body: fs.readFileSync(pdf) })).json();
const course = await api("teacher", "course_save", { _p: { title: "SSC ত্রিকোণমিতি", about: "ধাপে ধাপে ত্রিকোণমিতি, উদাহরণ আর অনুশীলনসহ।", goals_text: "অনুপাত বোঝা", subject: "math", level: "class_9", price_bdt: 300 } });
ok("a verified teacher makes a course", typeof course === "string", JSON.stringify(course));
for (const [i, t] of ["অনুপাত", "অভেদ", "উচ্চতা"].entries()) { const r = await api("teacher", "lesson_save", { _p: { course_id: course, module: "অধ্যায় ১", title: t, kind: "pdf", file_key: up.key, free: i === 0 } }); if (r?.code) ok(`lesson ${i}`, false, JSON.stringify(r)); }
ok("the teacher sends it", (await api("teacher", "course_submit", { _id: course, _own: true })) === "pending");
await as("admin");
await go("/admin/courses");
ok("the admin sees the course", await until(/ত্রিকোণমিতি/), await text());
await shot("admin-course");
ok("the admin approves it", (await api("admin", "admin_course_review", { _id: course, _ok: true })) === true);
await as("student");
await go("/courses");
ok("it is in the shop", await until(/ত্রিকোণমিতি/), await text());
const code = (await api("student", "my_courses")) && (await api("teacher", "teach_courses")).courses[0];
await go(`/courses/${code.code}`);
await shot("course");
await b.eval("[...document.querySelectorAll('main button')].find(e=>/৳|কিনুন|নিন/.test(e.innerText)&&e.getBoundingClientRect().width)?.click()");
await b.wait(900);
ok("buying leads to payment", /\/pay\//.test(await at()), await text());
const locked = (await fetch(`${B}/api/lesson?id=${code.items[1].id}`, { headers: { cookie: cookies.student } })).status;
ok("a paid lesson is shut before payment", locked === 403, locked);
ok("the course is paid", await settle("student", "CR12CD34EF"), await text());
ok("and the lesson opens", (await fetch(`${B}/api/lesson?id=${code.items[1].id}`, { headers: { cookie: cookies.student } })).status === 200);
await go(`/learn/${code.code}`);
await b.wait(900); await shot("learn");
ok("the class page shows the lessons", /উচ্চতা/.test(await text()), await text());

// ── MathSprint 3.0: registration day, exam day, results ──
await jump("2027-01-10T04:00:00Z");
await as("student", { tsc_id: S });
await go("/mathsprint/register/3.0");
await until(/পরীক্ষার ধরন|কোন/); await b.wait(700);
await b.eval("document.querySelector('main [role=radio],main [aria-pressed]')?.click()");
await b.eval("(()=>{const i=[...document.querySelectorAll('main input')],s=(e,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}))};s(i[0],'Journey Student');s(i.find(e=>e.inputMode==='tel'),'01799999999')})()");
await b.wait(300); await shot("sprint-register");
await b.eval("[...document.querySelectorAll('main button')].filter(e=>e.innerText.trim()&&!e.disabled).pop().click()"); await b.wait(1500);
ok("registration is done", /leaderboard/.test(await at()), await text());
await go("/mathsprint/exam/3.0");
ok("the exam stays shut before its hour", !(await b.eval("!!document.querySelector('main img')")), await text());
await jump("2027-02-06T04:01:00Z");
await as("student", { tsc_id: S });
await go("/mathsprint/exam/3.0");
await b.wait(900);
ok("the exam opens at ten", await b.eval("document.querySelectorAll('main button').length") >= 4, await text());
await shot("sprint-exam");
for (let i = 0; i < 10; i++) { await b.eval("[...document.querySelectorAll('main button')].filter(e=>/^[A-D]$/.test(e.innerText.trim())&&!e.disabled)[0]?.click()"); await b.wait(500); }
await b.wait(700);
ok("ten answers finish the paper", /শেষ|জমা|ধন্যবাদ|সম্পন্ন/.test(await text()), await text());
await shot("sprint-end");
await go("/mathsprint/leaderboard/3.0");
ok("the leaderboard page opens", (await text()).length > 300);
end();
