// The Preparation Companions: names and texts. Which ones are on sale, and their prices, come from the server.
export interface BookText { sprint: string; part: string; who: string; topics: string }
const bn: Record<string, BookText> = {
  "math-junior": { sprint: "MathSprint", part: "Junior", who: "১ম–৫ম শ্রেণি", topics: "Pattern, চটপট হিসাব, ভগ্নাংশ, ঘড়ি আর টাকা, মাথা খাটানোর ধাঁধা" },
  "math-mid": { sprint: "MathSprint", part: "Mid", who: "৬ষ্ঠ–৮ম শ্রেণি", topics: "বীজগণিত, সংখ্যাতত্ত্ব, জ্যামিতি, শতকরা আর গতি, গণনা, olympiad" },
  "math-senior": { sprint: "MathSprint", part: "Senior", who: "৯ম–১২শ, O/A Level ও ভর্তি পরীক্ষা", topics: "বীজগণিত, ত্রিকোণমিতি, calculus, স্থানাঙ্ক জ্যামিতি, বিন্যাস-সমাবেশ, olympiad" },
};
const en: Record<string, BookText> = {
  "math-junior": { sprint: "MathSprint", part: "Junior", who: "Classes 1–5", topics: "Patterns, quick sums, fractions, time and money, puzzles" },
  "math-mid": { sprint: "MathSprint", part: "Mid", who: "Classes 6–8", topics: "Algebra, number theory, geometry, percentages and speed, counting, olympiad" },
  "math-senior": { sprint: "MathSprint", part: "Senior", who: "Classes 9–12, O/A Level and admission", topics: "Algebra, trigonometry, calculus, coordinate geometry, counting, olympiad" },
};
const BN = {
  books: bn, title: "পরীক্ষার আগে একজন ভালো সাথী লাগে", eyebrow: "Preparation Companion",
  metaTitle: "Preparation Companion: Sprint-এর প্রস্তুতির বই, free অংশ সহ | TSC",
  metaDesc: "প্রতি বইয়ে ৫০টা বাছাই করা প্রশ্ন, ধাপে ধাপে সমাধান আর MMH Trick। ১০টা প্রশ্ন free download করে আজই শুরু করুন।",
  lead: "৫০টা বাছাই করা প্রশ্ন, ধাপে ধাপে সমাধান, আর প্রতিটায় একটা MMH Trick, যেটা একবার ধরতে পারলে ২ মিনিটের অঙ্ক ২০ সেকেন্ডে হয়। প্রতিটা উত্তর computer দিয়ে আবার মিলিয়ে দেখা।",
  freeTitle: "১০টা প্রশ্ন free", freeBody: "Login লাগবে না। Download করুন, বন্ধুদের পাঠান, একসাথে বসে সমাধান করুন।",
  free: "Free অংশ download", share: "বন্ধুকে পাঠান", copied: "Link copy হয়েছে", buy: "পুরো বই নিন", pay: "Payment শেষ করুন", open: "পুরো বই download", opening: "খুলছে…",
  yours: "এই বইটা আপনার", full: "৫০টা প্রশ্ন · বাংলা ও English · PDF", failed: "এখন হলো না। একটু পরে আবার চেষ্টা করুন।",
  honest: "বই না কিনলেও Sprint-এ আপনার সুযোগ একদম সমান। পরীক্ষা সবার জন্য free, আর বইয়ের প্রশ্ন হুবহু পরীক্ষায় আসবে না, আসবে ভাবার ধরনটা।",
  sprint: "Sprint-এর তারিখ দেখুন",
};
const EN: typeof BN = {
  books: en, title: "A good companion before the exam", eyebrow: "Preparation Companion",
  metaTitle: "Preparation Companion: Sprint practice books with a free part | TSC",
  metaDesc: "50 chosen questions in each book, worked solutions and MMH Tricks. Download 10 questions free and start today.",
  lead: "50 chosen questions, worked solutions, and an MMH Trick for each, the kind that turns a 2-minute problem into 20 seconds. Every answer was checked again by computer.",
  freeTitle: "10 questions free", freeBody: "No login needed. Download it, send it to friends and solve it together.",
  free: "Download the free part", share: "Send to a friend", copied: "Link copied", buy: "Get the full book", pay: "Finish the payment", open: "Download the full book", opening: "Opening…",
  yours: "This book is yours", full: "50 questions · Bangla and English · PDF", failed: "That didn't work. Please try again in a moment.",
  honest: "You have exactly the same chance in the Sprint without a book. The exam is free for everyone, and the book's questions won't appear in it word for word, only the way of thinking.",
  sprint: "See the Sprint dates",
};
export const companionText = (locale: string) => (locale === "bn" ? BN : EN);
