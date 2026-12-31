// Texts of BoostEdly MCQ, both languages side by side.
import type { Locale } from "~/i18n";

const bn = {
  metaDesc: "BoostEdly MCQ: Science, Commerce আর Arts-এর বিষয়ভিত্তিক MCQ। প্রতিদিন ১০টা প্রশ্ন free, প্রতিটার ব্যাখ্যাসহ।",
  title: "প্রতিদিন ১০টা MCQ, পরীক্ষার দিন আত্মবিশ্বাস", lead: "নিজের বিষয় বেছে নাও, ১০টা প্রশ্নের উত্তর দাও, সাথে সাথে ব্যাখ্যা দেখো। প্রতিদিনের সেট সবসময় free।",
  start: "আজকের free সেট", resume: "আজকের সেট শেষ করো", doneToday: "আজকের সেট শেষ", seeResult: "ফল আর ব্যাখ্যা", tomorrow: "কাল নতুন ১০টা প্রশ্ন পাবে। আজ আরও চাইলে League খেলো।",
  pickBody: "আজ যে বিষয়টা পড়ছ সেটাই বেছে নাও। দিনে একটা সেট, যেকোনো বিষয়ে।",
  questions: "প্রশ্ন", soon: "প্রশ্ন তৈরি হচ্ছে", play: "শুরু করো", packOwned: "Pack চালু", pack: "Model Test pack", packReview: "Payment যাচাই চলছে", packPay: "Payment শেষ করো",
  packTitle: "পুরো বিষয়টা গুছিয়ে ফেলো", packBody: "এক বিষয়ের Model Test pack। একবার কিনলে মেয়াদ নেই।",
  packList: ["১০টা Model Test, প্রতিটায় ১০টা প্রশ্ন আর ১০ মিনিট সময়", "এক pack-এ ১০০টা আলাদা প্রশ্ন, একটাও দুবার নয়", "ভুলের খাতা: যেগুলো ভুল হয়েছে শুধু সেগুলোই আবার", "কোন topic-এ আরেকটু সময় দিলে নম্বর বাড়বে, তার হিসাব"],
  buy: (p: string) => `${p} দিয়ে নাও`, packOnly: "যে বিষয়ে ১০০টা প্রশ্ন তৈরি, শুধু সেখানেই pack পাওয়া যায়।",
  tests: "Model Test", wrongBook: "ভুলের খাতা", wrongN: (n: string) => `${n}টা প্রশ্ন আবার দেখার মতো`, wrongNone: "এখন কোনো ভুল জমা নেই, দারুণ!", practise: "আবার চেষ্টা করো",
  topics: "যেখানে সময় দিলে নম্বর বাড়বে", topicsNone: "কয়েকটা সেট দিলেই এখানে তোমার topic-এর হিসাব আসবে।", accuracy: "সঠিক", sets: "সেট", mine: "তোমার অগ্রগতি",
  rules: ["সঠিক উত্তরে ১, ভুলে ০.২৫ কমে, বাদ দিলে কিছু কমে না। আসল admission পরীক্ষার মতোই।", "উত্তর জমা দেওয়ার পর সব প্রশ্নের ব্যাখ্যা খুলবে।", "প্রশ্নে ভুল মনে হলে জানাও, TSC দেখে ঠিক করে দেয়।"], rulesTitle: "নিয়ম তিনটাই",
  admTitle: "University Admission", admBody: "জগন্নাথ (B, C, D unit) আর কুমিল্লা (B, C unit) বিশ্ববিদ্যালয়ের model test আর practice সেট BoostEdly MCQ-র admission পাতায়।", admCta: "Admission পাতা খোলো", admNote: "আলাদা ঠিকানা, তাই সেখানে আলাদা login লাগবে।",
  leagueCta: "TSC League খেলো",
  // set
  kinds: { daily: "আজকের সেট", test: "Model Test", wrong: "ভুলের খাতা" }, answered: (a: string, b: string) => `${b}টার মধ্যে ${a}টা উত্তর দিয়েছ`, submit: "জমা দাও", submitAsk: (n: string) => `${n}টা প্রশ্ন ফাঁকা আছে। ফাঁকায় নম্বর কমে না। জমা দেবে?`, timeUp: "সময় শেষ, উত্তর জমা হয়েছে",
  clear: "মুছে দাও", result: "তোমার নম্বর", of: "এর মধ্যে", right: "সঠিক", wrong: "ভুল", left: "বাদ", great: "দারুণ হয়েছে!", good: "ভালো এগোচ্ছ!", keep: "প্রতিটা ব্যাখ্যা দেখো, পরের বার অনেকটা এগিয়ে থাকবে।", explain: "ব্যাখ্যা", yours: "তোমার উত্তর", back: "BoostEdly MCQ", report: "প্রশ্নে সমস্যা আছে?", reported: "জানানোর জন্য ধন্যবাদ",
  needPack: "এই অংশ Model Test pack-এর সাথে খোলে।", none: "এই বিষয়ের প্রশ্ন তৈরি হচ্ছে।",
};
const en: typeof bn = {
  metaDesc: "BoostEdly MCQ: subject-wise MCQ for Science, Commerce and Arts. Ten free questions a day, each explained.",
  title: "Ten MCQs a day, confidence on exam day", lead: "Pick your subject, answer ten questions and see why right away. The daily set is always free.",
  start: "Today's free set", resume: "Finish today's set", doneToday: "Today's set is done", seeResult: "Result & explanations", tomorrow: "Ten new questions tomorrow. Want more today? Play the League.",
  pickBody: "Pick what you are studying today. One set a day, in any subject.",
  questions: "questions", soon: "Questions on the way", play: "Start", packOwned: "Pack active", pack: "Model Test pack", packReview: "Checking your payment", packPay: "Finish payment",
  packTitle: "Get a whole subject in order", packBody: "A Model Test pack for one subject. Buy once, no expiry.",
  packList: ["10 Model Tests, each 10 questions in 10 minutes", "100 different questions in a pack, none twice", "Mistake book: only what you got wrong, again", "Which topics will lift your marks most"],
  buy: (p) => `Get it for ${p}`, packOnly: "Packs are offered only for subjects with 100 questions ready.",
  tests: "Model Tests", wrongBook: "Mistake book", wrongN: (n) => `${n} questions worth another look`, wrongNone: "No mistakes waiting, great!", practise: "Try again",
  topics: "Where a little time lifts your marks", topicsNone: "Finish a few sets and your topics will show here.", accuracy: "right", sets: "sets", mine: "Your progress",
  rules: ["1 for a right answer, 0.25 off for a wrong one, nothing off for a blank. Just like real admission tests.", "Explanations open for every question once you hand in.", "If a question looks wrong, tell us and TSC will fix it."], rulesTitle: "Three rules, that's all",
  admTitle: "University Admission", admBody: "Model tests and practice sets for Jagannath (units B, C, D) and Cumilla (units B, C) universities are on BoostEdly MCQ's admission site.", admCta: "Open the admission site", admNote: "It is a separate address with its own login.",
  leagueCta: "Play TSC League",
  kinds: { daily: "Today's set", test: "Model Test", wrong: "Mistake book" }, answered: (a, b) => `${a} of ${b} answered`, submit: "Hand in", submitAsk: (n) => `${n} questions are blank. Blanks cost nothing. Hand in?`, timeUp: "Time is up, your answers are in",
  clear: "Clear", result: "Your marks", of: "out of", right: "right", wrong: "wrong", left: "blank", great: "Excellent!", good: "Good going!", keep: "Read each explanation and you will be well ahead next time.", explain: "Why", yours: "Your answer", back: "BoostEdly MCQ", report: "Something wrong here?", reported: "Thank you for telling us",
  needPack: "This opens with the Model Test pack.", none: "Questions for this subject are on the way.",
};
export const mcqText = (l: Locale) => (l === "bn" ? bn : en);
