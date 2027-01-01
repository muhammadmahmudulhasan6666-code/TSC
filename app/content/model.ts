// Texts of the model tests, both languages side by side.
import type { Locale } from "~/i18n";

const bn = {
  metaTitle: "Model Test: আসল ভর্তি পরীক্ষার ধাঁচে | TSC", metaDesc: "Medical, ঢাবি, GST, CUET আর কৃষি গুচ্ছের আসল মানবণ্টনে পুরো Model Test। প্রতিবার নতুন প্রশ্ন, শেষে বিষয় ধরে ফল।",
  title: "পরীক্ষার দিনের আগে, পরীক্ষার মতোই", lead: "যেখানে ভর্তি হতে চাও সেটা বাছো। সেই পরীক্ষার মানবণ্টন আর সময় মেনে পুরো প্রশ্নপত্র তৈরি হবে, প্রতিবার নতুন।",
  pick: "কোন পরীক্ষা?", own: "নিজের ধাঁচ", ownBody: "বিষয় আর সংখ্যা তোমার", q: (k: string) => `${k}টা প্রশ্ন`, min: (k: string) => `${k} মিনিট`, marks: (k: string) => `${k} নম্বর`, soon: "প্রশ্ন জমছে",
  shape: "প্রশ্নপত্রের ধাঁচ", choose: (k: string) => `যেকোনো ${k}টা বাছো`, need: (a: string) => `এর মধ্যে ${a} অন্তত একটা লাগবে।`, each: (m: string) => `প্রতিটা ${m} নম্বর`, time: "সময় (মিনিট)", reset: "আসল ধাঁচে ফেরাও", less: "কমাও", more: "বাড়াও", add: "বিষয় যোগ করো",
  sum: (q: string, m: string, f: string) => `${q}টা প্রশ্ন, ${m} মিনিট, পূর্ণমান ${f}`, cut: "ভুল উত্তরে সেই প্রশ্নের নম্বরের ২৫% কাটা যায়।",
  bad: { subject: "এই পরীক্ষায় এভাবে বিষয় নেওয়া যায় না। ওপরের নিয়মটা মিলিয়ে নাও।", size: "একটা Model Test-এ ১০ থেকে ১০০টা প্রশ্ন রাখা যায়। এর বেশি কোনো ভর্তি পরীক্ষায় একবারে আসে না।", shape: "মানবণ্টনটা আসল পরীক্ষা থেকে অনেক দূরে চলে গেছে। এমন প্রস্তুতি তোমার কাজে আসবে না।", time: "সময়টা আসল পরীক্ষার সাথে মেলে না। একটু বদলে নাও।" },
  stock: (s: string) => `${s}-এর যথেষ্ট প্রশ্ন এখনো জমেনি। জমলেই খুলে দেব।`, tell: "তোমার পরীক্ষায় সত্যিই এই ধাঁচ?", tellBody: "প্রমাণসহ একটা screenshot দিয়ে TSC-কে জানাও। ঠিক হলে ধাঁচটা যোগ করে দেব।", tellCta: "WhatsApp-এ জানাও",
  tellText: (p: string, parts: string, m: string) => `আসসালামু আলাইকুম। Model Test-এ এই ধাঁচটা চাই:\n${p}\n${parts}\nসময়: ${m} মিনিট\nবিজ্ঞপ্তির screenshot দিচ্ছি।`,
  start: "Model Test শুরু করো", resume: "চলমান পরীক্ষায় ফিরে যাও", startNote: "শুরু করলে ঘড়ি আর থামে না। হাতে পুরো সময় নিয়ে বসো।", login: "Login করে শুরু করো",
  locked: "Model Test আসছে", lockedBody: "প্রশ্নপত্র তৈরি, দামটা ঠিক হলেই খুলে দেব। ততদিন TSC MCQ-র পরীক্ষাগুলো দাও।", mcq: "TSC MCQ-তে যাও", plan: "Model Test সহ Premium", planBody: "Premium-এর সবকিছু, সাথে আসল ধাঁচের পুরো Model Test। আগের Premium-এর দিন বাকি থাকলে সেগুলো এর পরে যোগ হয়ে যায়।", planList: ["আসল পরীক্ষার মানবণ্টন, সময় আর নম্বর কাটা", "প্রতিবার নতুন প্রশ্ন, আগে দেখা প্রশ্ন সবার শেষে", "বিষয় ধরে ফল, সাথে প্রতিটা প্রশ্নের সমাধান", "দিনে সর্বোচ্চ ৬০০ প্রশ্ন, মানে ৬টা পুরো পরীক্ষা"], plain: "শুধু Premium",
  enough: "আজ ৬০০ প্রশ্নের সীমা শেষ। এবার ভুলগুলো দেখে নাও, কাল সকাল ৬টায় আবার।", mine: "আমার Model Test", none: "প্রথম Model Test দিলে ফল এখানে জমবে।", running: "চলছে",
  sheet: "বিষয় ধরে ফল", subject: "বিষয়", right: "সঠিক", wrong: "ভুল", left: "ফাঁকা", score: "নম্বর", weakest: (s: string) => `সবচেয়ে বেশি নম্বর বাড়ানোর জায়গা: ${s}`, again: "আরেকটা Model Test", jump: "বিষয়ে যাও",
  source: "মানবণ্টন ভর্তি তথ্যের পাতা থেকে মেলানো, ২ জানুয়ারি ২০২৭। চূড়ান্ত নিয়ম সবসময় বিশ্ববিদ্যালয়ের নিজের বিজ্ঞপ্তিতে।",
};
const en: typeof bn = {
  metaTitle: "Model tests shaped like the real exam | TSC", metaDesc: "Full model tests with the real mark distribution of Medical, DU, GST, CUET and the agriculture cluster. New questions every time, results by subject.",
  title: "Sit the exam before the exam", lead: "Pick where you want to get in. A full paper is made with that exam's own distribution and time, new every time.",
  pick: "Which exam?", own: "My own shape", ownBody: "You set subjects and numbers", q: (k) => `${k} questions`, min: (k) => `${k} minutes`, marks: (k) => `${k} marks`, soon: "Questions on the way",
  shape: "The shape of the paper", choose: (k) => `Choose any ${k}`, need: (a) => `At least one of ${a} is needed.`, each: (m) => `${m} marks each`, time: "Time (minutes)", reset: "Back to the real shape", less: "Fewer", more: "More", add: "Add a subject",
  sum: (q, m, f) => `${q} questions, ${m} minutes, ${f} marks`, cut: "A wrong answer costs 25% of that question's marks.",
  bad: { subject: "This exam does not take subjects that way. Check the rule above.", size: "A model test holds 10 to 100 questions. No admission exam asks more in one sitting.", shape: "This is now far from the real distribution, so it would not prepare you for it.", time: "The time does not match the real exam. Please adjust it." },
  stock: (s) => `There are not enough ${s} questions yet. It opens as soon as there are.`, tell: "Is this really your exam's shape?", tellBody: "Send TSC a screenshot that shows it. If it is right, we will add it.", tellCta: "Tell us on WhatsApp",
  tellText: (p, parts, m) => `Assalamu alaikum. I would like this shape in Model Test:\n${p}\n${parts}\nTime: ${m} minutes\nI am sending a screenshot of the notice.`,
  start: "Start the model test", resume: "Back to the running exam", startNote: "Once started the clock does not stop, so sit down with the full time in hand.", login: "Log in to start",
  locked: "Model tests are coming", lockedBody: "The papers are ready. They open once the price is set. Until then, take the TSC MCQ exams.", mcq: "Go to TSC MCQ", plan: "Premium with model tests", planBody: "Everything in Premium, and full model tests in the real shape. Days left of your Premium are added after it.", planList: ["Real distribution, time and marks cut", "New questions every time; ones you have seen come last", "Results by subject, with every question solved", "Up to 600 questions a day: six full exams"], plain: "Premium only",
  enough: "You have reached today's 600 questions. Look through your mistakes now; more at 6 am.", mine: "My model tests", none: "Your results will gather here after the first one.", running: "Running",
  sheet: "Result by subject", subject: "Subject", right: "Right", wrong: "Wrong", left: "Blank", score: "Marks", weakest: (s) => `Most marks to gain: ${s}`, again: "Another model test", jump: "Go to subject",
  source: "Distributions gathered from admission pages on 2 January 2027. The university's own notice always has the final word.",
};
export const modelText = (l: Locale) => (l === "bn" ? bn : en);
