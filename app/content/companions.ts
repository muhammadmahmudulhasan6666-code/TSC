// The Preparation Companions: names and texts. Which ones are on sale, and their prices, come from the server.
export interface BookText { sprint: string; part: string; who: string; topics: string }
const bn: Record<string, BookText> = {
  "math-junior": { sprint: "MathSprint", part: "Math · Junior", who: "১ম–৫ম শ্রেণি", topics: "Pattern, চটপট হিসাব, ভগ্নাংশ, ঘড়ি আর টাকা, মাথা খাটানোর ধাঁধা" },
  "math-mid": { sprint: "MathSprint", part: "Math · Mid", who: "৬ষ্ঠ–৮ম শ্রেণি", topics: "বীজগণিত, সংখ্যাতত্ত্ব, জ্যামিতি, শতকরা আর গতি, গণনা, olympiad" },
  "math-senior": { sprint: "MathSprint", part: "Math · Senior", who: "৯ম–১২শ, O/A Level ও ভর্তি পরীক্ষা", topics: "বীজগণিত, ত্রিকোণমিতি, calculus, স্থানাঙ্ক জ্যামিতি, বিন্যাস-সমাবেশ, olympiad" },
  "physics-ssc": { sprint: "PhysicsSprint", part: "Physics · SSC", who: "৯ম–১০ম শ্রেণি ও O Level", topics: "গতি, বল, শক্তি, চাপ, তাপ, শব্দ, আলো, বিদ্যুৎ, আধুনিক পদার্থবিজ্ঞান" },
  "physics-hsc": { sprint: "PhysicsSprint", part: "Physics · HSC", who: "১১শ–১২শ, A Level ও engineering ভর্তি", topics: "ভেক্টর, গতিবিদ্যা, মহাকর্ষ, তরঙ্গ, গ্যাস, বিদ্যুৎ ও চুম্বক, আলো, আধুনিক পদার্থবিজ্ঞান" },
  "chem-ssc": { sprint: "ChemSprint", part: "Chemistry · SSC", who: "৯ম–১০ম শ্রেণি ও O Level", topics: "পর্যায় সারণি, মোল, দ্রবণ, বিক্রিয়া, অম্ল-ক্ষার, বন্ধন, জৈব রসায়ন" },
  "chem-hsc": { sprint: "ChemSprint", part: "Chemistry · HSC", who: "১১শ–১২শ, A Level ও ভর্তি পরীক্ষা", topics: "পরমাণুর গঠন, জারণ-বিজারণ, বিক্রিয়ার গতি, সাম্য, তড়িৎ রসায়ন, গ্যাস, জৈব রসায়ন" },
  "bio-ssc": { sprint: "BioSprint", part: "Biology · SSC", who: "৯ম–১০ম শ্রেণি ও O Level", topics: "কোষ, শ্রেণিবিন্যাস, পুষ্টি, রক্ত ও সংবহন, সমন্বয়, বংশগতি, পরিবেশ" },
  "bio-hsc": { sprint: "BioSprint", part: "Biology · HSC", who: "১১শ–১২শ, A Level ও medical ভর্তি", topics: "অণুজীব, DNA ও জিন, কোষ বিভাজন, বংশগতি, মানব শারীরতত্ত্ব, রোগ প্রতিরোধ" },
};
const en: Record<string, BookText> = {
  "math-junior": { sprint: "MathSprint", part: "Math · Junior", who: "Classes 1–5", topics: "Patterns, quick sums, fractions, time and money, puzzles" },
  "math-mid": { sprint: "MathSprint", part: "Math · Mid", who: "Classes 6–8", topics: "Algebra, number theory, geometry, percentages and speed, counting, olympiad" },
  "math-senior": { sprint: "MathSprint", part: "Math · Senior", who: "Classes 9–12, O/A Level and admission", topics: "Algebra, trigonometry, calculus, coordinate geometry, counting, olympiad" },
  "physics-ssc": { sprint: "PhysicsSprint", part: "Physics · SSC", who: "Classes 9–10 and O Level", topics: "Motion, force, energy, pressure, heat, sound, light, electricity, modern physics" },
  "physics-hsc": { sprint: "PhysicsSprint", part: "Physics · HSC", who: "Classes 11–12, A Level and engineering admission", topics: "Vectors, dynamics, gravitation, waves, gases, electricity and magnetism, light, modern physics" },
  "chem-ssc": { sprint: "ChemSprint", part: "Chemistry · SSC", who: "Classes 9–10 and O Level", topics: "Periodic table, mole, solutions, reactions, acids and bases, bonding, organic chemistry" },
  "chem-hsc": { sprint: "ChemSprint", part: "Chemistry · HSC", who: "Classes 11–12, A Level and admission", topics: "Atomic structure, redox, kinetics, equilibrium, electrochemistry, gases, organic chemistry" },
  "bio-ssc": { sprint: "BioSprint", part: "Biology · SSC", who: "Classes 9–10 and O Level", topics: "Cells, classification, nutrition, blood and transport, coordination, genetics, ecology" },
  "bio-hsc": { sprint: "BioSprint", part: "Biology · HSC", who: "Classes 11–12, A Level and medical admission", topics: "Microbes, DNA and genes, cell division, genetics, human physiology, immunity" },
};
const BN = {
  books: bn, title: "পরীক্ষার আগে একজন ভালো সাথী লাগে", eyebrow: "Preparation Companion",
  metaTitle: "Preparation Companion: Sprint-এর প্রস্তুতির বই, free অংশ সহ | TSC",
  metaDesc: "প্রতি বইয়ে ৫০টা বাছাই করা প্রশ্ন, ধাপে ধাপে সমাধান আর MMH Trick। ১০টা প্রশ্ন free download করে আজই শুরু করুন।",
  lead: "৫০টা বাছাই করা প্রশ্ন, ধাপে ধাপে সমাধান, আর প্রতিটায় একটা MMH Trick, যেটা একবার ধরতে পারলে ২ মিনিটের অঙ্ক ২০ সেকেন্ডে হয়। হিসাবের উত্তর computer দিয়ে আর Biology-র তথ্য পাঠ্যবই ধরে মিলিয়ে দেখা।",
  freeTitle: "১০টা প্রশ্ন free", freeBody: "Login করলেই খুলে যাবে। Download করুন, বন্ধুদের সাথে বসে সমাধান করুন।", freeLogin: "Login করে free নিন",
  free: "Free অংশ download", share: "বন্ধুকে পাঠান", copied: "Link copy হয়েছে", buy: "পুরো বই নিন", pay: "Payment শেষ করুন", open: "বইটা পড়ুন",
  yours: "এই বইটা আপনার", full: "৫০টা প্রশ্ন · বাংলা ও English · TSC-তে বসে যত বার খুশি", failed: "এখন হলো না। একটু পরে আবার চেষ্টা করুন।",
  honest: "বই না কিনলেও Sprint-এ আপনার সুযোগ একদম সমান। পরীক্ষা সবার জন্য free, আর বইয়ের প্রশ্ন হুবহু পরীক্ষায় আসবে না, আসবে ভাবার ধরনটা।",
  sprint: "Sprint-এর তারিখ দেখুন",
};
const EN: typeof BN = {
  books: en, title: "A good companion before the exam", eyebrow: "Preparation Companion",
  metaTitle: "Preparation Companion: Sprint practice books with a free part | TSC",
  metaDesc: "50 chosen questions in each book, worked solutions and MMH Tricks. Download 10 questions free and start today.",
  lead: "50 chosen questions, worked solutions, and an MMH Trick for each, the kind that turns a 2-minute problem into 20 seconds. Calculated answers were checked again by computer, and the biology facts against textbooks.",
  freeTitle: "10 questions free", freeBody: "It opens as soon as you log in. Download it and solve it with friends.", freeLogin: "Log in to get it free",
  free: "Download the free part", share: "Send to a friend", copied: "Link copied", buy: "Get the full book", pay: "Finish the payment", open: "Read the book",
  yours: "This book is yours", full: "50 questions · Bangla and English · read on TSC as often as you like", failed: "That didn't work. Please try again in a moment.",
  honest: "You have exactly the same chance in the Sprint without a book. The exam is free for everyone, and the book's questions won't appear in it word for word, only the way of thinking.",
  sprint: "See the Sprint dates",
};
export const companionText = (locale: string) => (locale === "bn" ? BN : EN);
