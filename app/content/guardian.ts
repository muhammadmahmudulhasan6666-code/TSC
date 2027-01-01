// Texts of the report a student sends home.
import type { Locale } from "~/i18n";

const bn = {
  tab: "অভিভাবকের Report", title: "বাসায় দেখানোর মতো হিসাব", body: "কত পরীক্ষা দিলে, কত নম্বর থাকে, কোথায় আরও সময় দরকার। যখন ইচ্ছা খোলো, এক চাপে পাঠাও।",
  spans: { 7: "৭ দিন", 30: "৩০ দিন", 0: "Premium-এর পর থেকে" } as Record<number, string>,
  locked: "এই report Premium-এর সাথে থাকে", lockedBody: "কয়টা পরীক্ষা, সাধারণত কত নম্বর, কোন বিষয়ে ভালো আর কোথায় সময় দরকার, সব এক পাতায়। অভিভাবককে সরাসরি পাঠানো যায়।", see: "Premium দেখো",
  none: "এই সময়ে কোনো পরীক্ষা নেই। একটা দিলেই report তৈরি হয়ে যাবে।",
  exams: "পরীক্ষা", days: "দিন পড়েছে", usual: "গড় নম্বর", best: "সেরা", time: "মোট সময়", asked: "প্রশ্ন", hm: (h: string, m: string) => (h === "০" ? `${m} মিনিট` : `${h} ঘণ্টা ${m} মিনিট`),
  up: (k: string) => `আগের একই সময়ের চেয়ে গড় ${k}% বেশি`, down: (k: string) => `আগের একই সময়ের চেয়ে গড় ${k}% কম`, same: "গড় আগের মতোই আছে",
  subjects: "বিষয় ধরে সঠিক উত্তর", of: (r: string, t: string) => `${t}টায় ${r}টা`, weak: "এখন এখানে সময় দিলে ভালো", models: "Model Test", last: "শেষ পরীক্ষা",
  send: "অভিভাবককে পাঠাও", note: "শুধু তোমার নাম আর ফল যায়। phone নম্বর, ঠিকানা বা school যায় না।",
  text: (name: string, span: string, rows: string) => `${name ? `${name}-এর পড়ার` : "পড়ার"} হিসাব, ${span} (TSC MCQ)\n\n${rows}\n\n`,
};
const en: typeof bn = {
  tab: "Guardian report", title: "Something to show at home", body: "How many exams, the usual marks, and where more time would help. Open it whenever you like and send it in one tap.",
  spans: { 7: "7 days", 30: "30 days", 0: "Since Premium" },
  locked: "This report comes with Premium", lockedBody: "Exams taken, usual marks, strong subjects and where time is needed, on one page. It can go straight to a guardian.", see: "See Premium",
  none: "No exams in this time. Take one and the report is ready.",
  exams: "Exams", days: "Days studied", usual: "Average marks", best: "Best", time: "Time in exams", asked: "Questions", hm: (h, m) => (h === "0" ? `${m} min` : `${h} h ${m} min`),
  up: (k) => `Average up ${k}% on the same time before`, down: (k) => `Average down ${k}% on the same time before`, same: "Average about the same as before",
  subjects: "Right answers by subject", of: (r, t) => `${r} of ${t}`, weak: "Time would help most here", models: "Model tests", last: "Last exam",
  send: "Send to a guardian", note: "Only your name and results go. No phone number, address or school.",
  text: (name, span, rows) => `${name ? `${name}'s study` : "Study"} record, ${span} (TSC MCQ)\n\n${rows}\n\n`,
};
export const guardianText = (l: Locale) => (l === "bn" ? bn : en);
