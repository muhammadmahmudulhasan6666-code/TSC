// Texts of TSC MCQ, both languages side by side.
import type { Locale } from "~/i18n";

const bn = {
  metaTitle: "TSC MCQ: একই পরীক্ষা, সারা দেশে তোমার rank | TSC",
  metaDesc: "বিষয় আর topic ধরে MCQ পরীক্ষা, আর বিগত ভর্তি পরীক্ষার প্রশ্ন। প্রতিটা পরীক্ষায় rank আর ব্যাখ্যা। প্রতিদিন free।",
  title: "একই পরীক্ষা সবার, তুমি কততম?", lead: (n: string) => `১০টা MCQ, ৮ মিনিট। জমা দিলেই নম্বর, ব্যাখ্যা আর সবার মধ্যে তোমার rank। প্রতিদিন ${n}টা পরীক্ষা free।`,
  start: "পরীক্ষা বেছে নাও", dash: "আমার হিসাব",
  rules: ["সঠিক উত্তরে ১, ভুলে ০.২৫ কমে, ফাঁকা রাখলে কিছু কমে না।", "সময় শেষ হলে উত্তর নিজে থেকেই জমা হয়।", "প্রথমবারের নম্বরেই rank হয়। পরে আবার দিলে সেটা নিজের practice।"], rulesTitle: "নিয়ম সহজ",
  admTitle: "University Admission", admBody: "সাল আর unit ধরে বিগত ভর্তি পরীক্ষার প্রশ্ন।", exams: "পরীক্ষা", soon: "প্রশ্ন তৈরি হচ্ছে",
  todayLeft: (a: string, b: string) => `আজকের free: ${b}টার মধ্যে ${a}টা দিয়েছ`, unlimited: "Premium চালু: যত খুশি পরীক্ষা", until: "মেয়াদ", total: "মোট পরীক্ষা", today: "আজ", accuracy: "সঠিক", week: "গত ৭ দিন", recent: "সাম্প্রতিক ফল", none: "প্রথম পরীক্ষাটা দিলেই এখানে তোমার নম্বর আর rank আসবে।",
  rankOf: (r: string, p: string) => `${p} জনে ${r}`, wrongBook: "ভুলের খাতা", wrongN: (n: string) => `${n}টা প্রশ্ন আবার দেখার মতো`, wrongNone: "এখন কোনো ভুল জমা নেই, দারুণ!", practise: "আবার চেষ্টা করো", topics: "এখানে সময় দিলে নম্বর বাড়বে", topicsNone: "আর কয়েকটা পরীক্ষা দিলে topic-এর হিসাব আসবে।",
  premTitle: "সীমা ছাড়া প্রস্তুতি", premBody: "এক দামে সব বিষয়। নিজে থেকে টাকা কাটে না, মেয়াদ শেষে ইচ্ছা হলে আবার নাও।",
  premList: ["যত খুশি পরীক্ষা, সব বিষয় আর topic-এ", "নিজের Test: বিষয়, কাঠিন্য তোমার পছন্দে", "ভুলের খাতা: যেগুলো ভুল হয়েছে শুধু সেগুলোই আবার", "কোন topic-এ সময় দিলে নম্বর বাড়বে, তার হিসাব"], buy: (p: string) => `৩০ দিন ${p}`, pay: "Payment শেষ করো", more: "আরও ৩০ দিন যোগ করো",
  allSubjects: "সব বিষয়", n: "টা প্রশ্ন", min: "মিনিট", go: "শুরু", open: "চলছে", premOnly: "Premium", kinds: { set: "পরীক্ষা", past: "বিগত প্রশ্ন", wrong: "ভুলের খাতা", build: "নিজের Test" }, find: "Topic খোঁজো", noFind: "এই নামে কোনো topic পাওয়া যায়নি",
  ready: "প্রস্তুত?", readyBody: (n: string, m: string) => `${n}টা প্রশ্ন, ${m} মিনিট। শুরু করলেই ঘড়ি চলবে।`, begin: "শুরু করো", answered: (a: string, b: string) => `${b}টার মধ্যে ${a}টা উত্তর দিয়েছ`, submit: "জমা দাও", submitAsk: (n: string) => `${n}টা প্রশ্ন ফাঁকা আছে। ফাঁকায় নম্বর কমে না। জমা দেবে?`, timeUp: "সময় শেষ, উত্তর জমা হয়েছে",
  result: "তোমার নম্বর", right: "সঠিক", wrong: "ভুল", left: "ফাঁকা", rank: "তোমার rank", among: (n: string) => `${n} জনের মধ্যে`, firstEver: "এই পরীক্ষায় তুমিই প্রথম! Link পাঠিয়ে বন্ধুদের ডাকো।", again: "Practice হিসেবে গোনা হলো, rank হয় প্রথমবারের নম্বরে।", unranked: "সময়ের সীমা পেরিয়ে বা খুব দ্রুত জমা হওয়ায় এটা rank-এ আসেনি, নম্বর ঠিক আছে।",
  great: "দারুণ হয়েছে!", good: "ভালো এগোচ্ছ!", keep: "ব্যাখ্যাগুলো দেখো, পরের বার অনেকটা এগিয়ে থাকবে।", board: "এই পরীক্ষার সেরা ১০", you: "তুমি", hidden: "TSC Student", card: "Result card", invite: "বন্ধুকে ডাকো", retry: "আবার দাও", nextOne: "আরেকটা পরীক্ষা", review: "সব প্রশ্ন আর ব্যাখ্যা", explain: "ব্যাখ্যা", report: "প্রশ্নে সমস্যা আছে?", reported: "জানানোর জন্য ধন্যবাদ",
  shareText: (t: string, s: string) => `TSC MCQ-তে "${t}" পরীক্ষায় আমি পেয়েছি ${s}। তুমি কততম হবে?`, inviteText: (t: string) => `TSC MCQ-তে "${t}" পরীক্ষাটা দাও, দেখি কে এগিয়ে থাকে।`, copied: "Link copy হয়েছে", foot: "তুমি কততম হবে? এসে দেখো",
  build: "নিজের Test বানাও", buildBody: "যেটা দরকার, সেটাই অনুশীলন করো।", level: "কাঠিন্য", levels: { all: "মিশ্র", E: "সহজ", M: "মাঝারি", H: "কঠিন" }, count: "কয়টা প্রশ্ন", subject: "বিষয়",
  usedUp: "আজকের free পরীক্ষা শেষ", usedBody: "কাল আবার free পরীক্ষা পাবে। আজই চালিয়ে যেতে চাইলে Premium নাও, অথবা Quiz Vault খেলো।", needPrem: "এটা Premium-এর অংশ", vault: "Quiz Vault খেলো", gone: "এই পরীক্ষাটা এখন নেই।",
  rateQ: "প্রশ্নগুলো কেমন লাগল?", rated: "ধন্যবাদ! তোমার মতামতে প্রশ্ন আরও ভালো হবে।", like: "ভালো লেগেছে", ratedBy: (r: string, k: string) => `${k} জনের মতে ${r}/৫`,
  diary: "আমার পরীক্ষার ডায়েরি", diaryBody: "কোন দিন কয়টা পরীক্ষা দিলে, কোনটায় কত পেলে, সব এখানে।", all: "সব ফল দেখো", streak: "টানা দিন", activeDays: "মোট দিন", best: "সেরা ফল", last35: "গত ৫ সপ্তাহ", dayN: (d: string, k: string) => `${d}: ${k}টা পরীক্ষা`, share: "Share", moreRows: "আরও দেখো",
  freeTitle: (k: string) => `প্রতিদিন ${k}টা পরীক্ষা, একদম free`, freeBody: "১০টা প্রশ্ন, ৮ মিনিট। জমা দিলেই জানবে সারা দেশে তুমি কততম। কাল আবার নতুন সুযোগ।", slot: (k: string) => `Free পরীক্ষা ${k}`, slotDone: "দেওয়া হয়েছে", slotGo: "এখনই দাও", freeCta: "আজকেরটা শুরু করো", freePts: ["প্রতিটা পরীক্ষায় নিজের rank", "ভুল হলে সাথে সাথে ব্যাখ্যা", "ফল share করে বন্ধুকে challenge"], back: "TSC MCQ",
};
const en: typeof bn = {
  metaTitle: "TSC MCQ: one exam, your rank in the country | TSC",
  metaDesc: "MCQ exams by subject and topic, and past admission questions. A rank and explanations for every exam. Free every day.",
  title: "Same exam for everyone. Where do you stand?", lead: (n) => `10 MCQs, 8 minutes. Hand in to see your marks, the explanations and your rank. ${n} free exams a day.`,
  start: "Pick an exam", dash: "My numbers",
  rules: ["1 for a right answer, 0.25 off for a wrong one, nothing off for a blank.", "When time is up your answers are handed in for you.", "Your first attempt sets your rank. Later ones are practice."], rulesTitle: "Simple rules",
  admTitle: "University Admission", admBody: "Past admission questions, by year and unit.", exams: "exams", soon: "Questions on the way",
  todayLeft: (a, b) => `Free today: ${a} of ${b} taken`, unlimited: "Premium is on: no limit", until: "Until", total: "Exams taken", today: "Today", accuracy: "Right", week: "Last 7 days", recent: "Latest results", none: "Take your first exam and your marks and rank will show here.",
  rankOf: (r, p) => `${r} of ${p}`, wrongBook: "Mistake book", wrongN: (n) => `${n} questions worth another look`, wrongNone: "No mistakes waiting, great!", practise: "Try again", topics: "A little time here lifts your marks", topicsNone: "A few more exams and your topics will show here.",
  premTitle: "Prepare without limits", premBody: "One price, every subject. Nothing renews by itself; take it again when you want.",
  premList: ["As many exams as you like, every subject and topic", "Your own test: pick the subject and level", "Mistake book: only what you got wrong, again", "Which topics will lift your marks most"], buy: (p) => `${p} for 30 days`, pay: "Finish payment", more: "Add 30 more days",
  allSubjects: "All subjects", n: " questions", min: "min", go: "Start", open: "Open", premOnly: "Premium", kinds: { set: "Exam", past: "Past questions", wrong: "Mistake book", build: "My own test" }, find: "Find a topic", noFind: "No topic by that name",
  ready: "Ready?", readyBody: (n, m) => `${n} questions, ${m} minutes. The clock starts when you do.`, begin: "Start", answered: (a, b) => `${a} of ${b} answered`, submit: "Hand in", submitAsk: (n) => `${n} questions are blank. Blanks cost nothing. Hand in?`, timeUp: "Time is up, your answers are in",
  result: "Your marks", right: "right", wrong: "wrong", left: "blank", rank: "Your rank", among: (n) => `among ${n}`, firstEver: "You are the first to take this exam! Send the link to your friends.", again: "Counted as practice; the first attempt sets the rank.", unranked: "Handed in after time or very fast, so it is not ranked. Your marks stand.",
  great: "Excellent!", good: "Good going!", keep: "Read the explanations and you will be well ahead next time.", board: "Top 10 of this exam", you: "You", hidden: "TSC Student", card: "Result card", invite: "Invite a friend", retry: "Take it again", nextOne: "Another exam", review: "Every question, explained", explain: "Why", report: "Something wrong here?", reported: "Thank you for telling us",
  shareText: (t, s) => `I got ${s} in "${t}" on TSC MCQ. Where will you stand?`, inviteText: (t) => `Take "${t}" on TSC MCQ and let us see who leads.`, copied: "Link copied", foot: "Where will you stand?",
  build: "Build your own test", buildBody: "Practise exactly what you need.", level: "Level", levels: { all: "Mixed", E: "Easy", M: "Medium", H: "Hard" }, count: "Questions", subject: "Subject",
  usedUp: "Today's free exams are done", usedBody: "More free exams tomorrow. To go on today, get Premium or play the Quiz Vault.", needPrem: "This is part of Premium", vault: "Play Quiz Vault", gone: "This exam is no longer here.",
  rateQ: "How were the questions?", rated: "Thank you! It helps us make better questions.", like: "I liked it", ratedBy: (r, k) => `${r}/5 from ${k}`,
  diary: "My exam diary", diaryBody: "Which day, how many exams, what marks: all of it is here.", all: "See all results", streak: "Days in a row", activeDays: "Days in all", best: "Best result", last35: "Last 5 weeks", dayN: (d, k) => `${d}: ${k} exams`, share: "Share", moreRows: "Show more",
  freeTitle: (k) => `${k} exams every day, completely free`, freeBody: "10 questions, 8 minutes. Hand in and see where you stand in the country. New chances tomorrow.", slot: (k) => `Free exam ${k}`, slotDone: "Taken", slotGo: "Take it now", freeCta: "Start today's", freePts: ["Your own rank in every exam", "An explanation for every mistake", "Share your result, challenge a friend"], back: "TSC MCQ",
};
export const mcqText = (l: Locale) => (l === "bn" ? bn : en);
/** Bangla ordinals: ১ম, ২য়, ৩য়, ৪র্থ, ৬ষ্ঠ, ১১তম. */
export const ordinal = (n: number, l: Locale, digits: string) => (l === "en" ? `#${digits}` : digits + (["", "ম", "য়", "য়", "র্থ", "ম", "ষ্ঠ", "ম", "ম", "ম", "ম"][n] ?? "তম"));
