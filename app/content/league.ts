// Texts of honours and student profile pages, both languages side by side.
import type { Locale } from "~/i18n";
import { sprintName } from "~/lib/league";

const bn = {
  name: "TSC MCQ",
  metaDesc: "১০টা প্রশ্ন, ৫ মিনিট। পছন্দের বিষয়ে খেলো, নিজের স্কুল বা কলেজকে সবার উপরে তোলো। পুরোপুরি free।",
  title: "নিজের স্কুলকে জেতাও",
  titleB: "নিজের কলেজকে জেতাও",
  lead: "প্রতিদিন ১০টা প্রশ্ন। তোমার প্রতিটা সঠিক উত্তর তোমার প্রতিষ্ঠানকে এক ধাপ এগিয়ে দেয়।",
  play: "এখনই খেলো",
  invite: "সহপাঠীদের ডাকো",
  weekEnds: "এই সপ্তাহের শেষ হতে বাকি",
  day: "দিন", hour: "ঘণ্টা", min: "মিনিট",
  subjectsTitle: "তোমার মাঠ বেছে নাও",
  subjectsBody: "প্রতি বিষয়ে দিনে ৩টা run TSC MCQ-এ গোনা হয়, এরপর যত খুশি practice।",
  questions: "প্রশ্ন",
  leftToday: "আজ বাকি",
  practice: "Practice চলবে",
  subjects: {
    math: ["", "গণিত"], physics: ["", "পদার্থবিজ্ঞান"], chemistry: ["", "রসায়ন"], biology: ["", "জীববিজ্ঞান"], ict: ["", "ICT"], bangla: ["", "বাংলা"], english: ["", "English"], gk: ["", "সাধারণ জ্ঞান"],
    accounting: ["", "হিসাববিজ্ঞান"], business: ["", "ব্যবসায় উদ্যোগ"], finance: ["", "ফিন্যান্স ও ব্যাংকিং"], economics: ["", "অর্থনীতি"], history: ["", "ইতিহাস"], civics: ["", "পৌরনীতি"], geography: ["", "ভূগোল"], admission: ["", "University Admission"], engineering: ["", "Engineering"], medical: ["", "Medical"], unit_ka: ["", "ক Unit (Science)"], unit_kha: ["", "খ Unit (Arts)"], unit_ga: ["", "গ Unit (Commerce)"], unit_gha: ["", "ঘ Unit (বিভাগ পরিবর্তন)"], unit_cha: ["", "চ Unit (চারুকলা)"], mixed: ["", "ভুলের খাতা"], all: ["", "নিজের Test"],
  } as Record<string, [string, string]>,
  schoolBoard: "প্রতিষ্ঠানের লড়াই", playerBoard: "সেরা খেলোয়াড়", all: "সব বিষয়", science: "Science Arena", arts: "Culture Arena", kinds: ["সব প্রতিষ্ঠান", "স্কুল", "কলেজ"], scoreIs: "স্কোর", avgNote: "প্রতিষ্ঠানের স্কোর = সবার মোট পয়েন্ট ÷ (খেলোয়াড় + ১০)। তাই সহপাঠী বাড়লে স্কোর বাড়ে, আর ছোট স্কুলও বড় কলেজকে হারাতে পারে।",
  points: "পয়েন্ট", players: "জন খেলছে", you: "তুমি", mySchool: "তোমার প্রতিষ্ঠান", private: "TSC Student",
  boardEmpty: "নতুন সপ্তাহ, মাঠ একদম ফাঁকা। প্রথম নামটা তোমার প্রতিষ্ঠানের হোক।",
  lastWinner: "গত সপ্তাহের চ্যাম্পিয়ন",
  myCard: "তোমার এই সপ্তাহ", rank: "Rank", schoolRank: "প্রতিষ্ঠানের Rank", streak: "টানা দিন",
  gap: (n: string) => `তোমরা আর মাত্র ${n} পয়েন্ট আনলেই প্রতিষ্ঠান এক ধাপ উপরে!`,
  onTop: "তোমার প্রতিষ্ঠান এখন সবার উপরে। জায়গাটা ধরে রাখো!",
  joinSchool: "তোমার স্কুল বা কলেজের নাম দাও, পয়েন্ট সেখানেই যোগ হবে", schoolName: "স্কুল / কলেজের নাম", save: "Save করো", saved: "Save হয়েছে", badSchool: "প্রতিষ্ঠানের পুরো নামটা লেখো",
  how: "কীভাবে জিতবে",
  rules: [
    "প্রতি run-এ ১০টা প্রশ্ন, প্রতিটায় ৪৫ সেকেন্ড। সঠিক হলে ১০ পয়েন্ট, দ্রুত হলে আরও ৫ পর্যন্ত।",
    "ভুল উত্তরে ২.৫ পয়েন্ট কমে (পরীক্ষার −০.২৫-এর মতো)। নিশ্চিত না হলে বাদ দাও, তাতে কিছু কমে না।",
    "প্রতিষ্ঠানের স্কোর হয় খেলোয়াড়দের গড় থেকে। সহপাঠী যত বেশি, গড় তত পুরো গোনা হয়।",
    "প্রতিটা উত্তরের পরই ব্যাখ্যা, তাই হার-জিত যাই হোক শেখাটা থেকে যায়।",
    "শনিবার থেকে শুক্রবার এক সপ্তাহ। শেষে সেরা ৩ জন আর সেরা স্কুল ও সেরা কলেজের সবাই badge পায়।",
    "অংশ নিতে কোনো টাকা লাগে না। জয়ের পুরস্কার হলো স্বীকৃতি: rank, badge আর প্রতিষ্ঠানের নাম।",
  ],
  admTitle: "ভার্সিটি Admission-এর প্রস্তুতি?", admBody: "বিগত ভর্তি পরীক্ষার প্রশ্ন, topic ধরে ছোট পরীক্ষা আর ভুলের খাতা, সব TSC MCQ-তে।", admCta: "TSC MCQ খোলো",
  shareText: (s: string | null): string => (s ? `TSC MCQ-তে প্রতিদিন ৩টা পরীক্ষা free। ১০টা প্রশ্ন, ৮ মিনিট, সাথে সাথে rank। এসো, একসাথে দিই।` : "TSC MCQ-তে ১০টা প্রশ্ন, ৮ মিনিট। সারা দেশে তুমি কততম, দেখে নাও।"),
  copied: "Link copy হয়েছে",
  // play
  ready: "প্রস্তুত?", readyBody: "১০টা প্রশ্ন, প্রতিটায় ৪৫ সেকেন্ড। ভুলে ২.৫ কমে, বাদ দিলে কিছু কমে না। খেলার সময় এই পাতাতেই থেকো।", start: "শুরু করো", next: "পরেরটা", finish: "ফল দেখো",
  right: "দারুণ, সঠিক!", wrong: "এবার শিখে নিলে", late: "সময় শেষ, পরেরটায় মন দাও", answerIs: "সঠিক উত্তর", counted: "গোনা হচ্ছে", practiceRun: "Practice run",
  skip: "বাদ দাও", stay: "খেলার সময় এই পাতাতেই থাকো। বারবার বাইরে গেলে run যাচাইয়ে যায়।", held: "যাচাই চলছে", challenge: "বন্ধুকে challenge করো", card: "Result card", challengeText: (s: string, n: string) => `${s}-এ আমি ${n} পয়েন্ট পেয়েছি। একই ১০টা প্রশ্নে আমাকে হারাতে পারবে?`,
  challengeZero: (s: string) => `${s}-এর এই ১০টা প্রশ্ন বেশ কঠিন! তুমি কতগুলো পারবে?`, vsIntro: (w: string) => `${w} তোমাকে challenge করেছে`, vsBody: (n: string) => `একই ১০টা প্রশ্ন। তার স্কোর ${n}, এবার তোমার পালা।`, vsFriend: "তোমার বন্ধু", vsOwn: "এটা তোমার নিজের challenge। Link-টা বন্ধুকে পাঠাও।", vsWon: "তুমি জিতেছ!", vsLost: "দারুণ লড়েছ, আবার হয়ে যাক!", vsTie: "সমানে সমান!", cardLine: (a: string, b: string) => `${b}টার মধ্যে ${a}টা সঠিক`, cardFoot: "তুমি কত পাবে?",
  done: "Run শেষ!", doneGreat: "অসাধারণ খেলেছ!", correct: "সঠিক", again: "আরেকবার", board: "Leaderboard", review: "সব প্রশ্ন আর ব্যাখ্যা", report: "প্রশ্নে ভুল আছে", reported: "ধন্যবাদ, আমরা দেখছি", noQuestions: "এই বিষয়ের প্রশ্ন তৈরি হচ্ছে।", enough: "আজকের জন্য দারুণ হয়েছে। কাল আবার এসো!",
  // honours
  honours: "আমার অর্জন", honoursBody: "TSC-তে আপনার প্রতিটা অর্জন এক জায়গায়।", first: "প্রথম badge মাত্র এক run দূরে।", solved: "সঠিক উত্তর", bestStreak: "সেরা streak", taughtN: "Student পড়িয়েছেন",
  hideTitle: "আমার profile teacher-দের দেখান", hideBody: "যাচাই করা teacher-রা শুধু ছোট নাম, class, প্রতিষ্ঠান, জেলা আর badge দেখেন। ফোন, ঠিকানা আর ছবি কখনো না।", on: "দেখা যাচ্ছে", off: "লুকানো আছে", seeMine: "Profile দেখুন", share: "Share করুন",
  // students
  students: "Student খুঁজুন", studentsBody: "আগ্রহী আর মেধাবী student-দের চিনুন। তাদের যোগাযোগের তথ্য গোপন রাখা হয়।", search: "নাম, স্কুল, জেলা বা TSC ID", allEditions: "সব student", none: "এই খোঁজে কাউকে পাওয়া যায়নি", more: "আরও দেখুন", verifiedOnly: "যাচাই করা teacher-রা এই পাতা দেখতে পারেন। আপনার profile যাচাই হলেই খুলে যাবে।", toProfile: "Profile যাচাই করুন",
  studentGone: "এই profile এখন দেখা যাচ্ছে না।", msHistory: "MathSprint যাত্রা", score: "Score", participant: "অংশগ্রহণকারী", unlock: "যোগাযোগের অনুরোধ", subjectsOf: "যেসব বিষয়ে আগ্রহ",
  achievements: "অর্জন",
  // MathSprint edition page
  results: "ফলাফল", participants: "অংশগ্রহণকারী", schools: "স্কুল ও কলেজ", loginToSee: "অংশগ্রহণকারীদের দেখতে Log in করুন", login: "Log in", findPerson: "নাম বা স্কুল লিখুন", noneYet: "এই আসরের তালিকা registration শুরু হলে এখানে দেখা যাবে।",
  joined: "আপনি অংশ নিয়েছেন", people: "জন", who: "কারা ছিলেন",
  warmup: "Registration শুরুর আগে গা গরম করে নিন", warmupCta: "TSC MCQ-তে ঝালিয়ে নিন", honourTitle: "যা অর্জন করবেন",
  honourList: ["নিজের নামে যাচাইযোগ্য certificate", "Profile-এ এই আসরের স্থায়ী badge", "প্রতিষ্ঠানের নামসহ leaderboard-এ জায়গা", "প্রতি group-এর সেরা ৩ জন পাবে ১ মাসের TSC MCQ Premium, একদম free", "সেরা ৩ স্কুল আর ৩ কলেজ পাবে প্রতিষ্ঠানপ্রধানের নামে অভিনন্দনপত্র"],
};
type T = typeof bn;
const en: T = {
  name: "TSC MCQ",
  metaDesc: "10 questions, 5 minutes. Play your favourite subject and lift your school or college to the top. Completely free.",
  title: "Win it for your school",
  titleB: "Win it for your college",
  lead: "Ten questions a day. Every right answer moves your school one step up.",
  play: "Play now",
  invite: "Call your classmates",
  weekEnds: "This week ends in",
  day: "days", hour: "hours", min: "min",
  subjectsTitle: "Pick your arena",
  subjectsBody: "Three runs a day per subject count for the TSC MCQ. After that, practise as much as you like.",
  questions: "questions",
  leftToday: "Left today",
  practice: "Practice open",
  subjects: { math: ["", "Maths"], physics: ["", "Physics"], chemistry: ["", "Chemistry"], biology: ["", "Biology"], ict: ["", "ICT"], bangla: ["", "Bangla"], english: ["", "English"], gk: ["", "General knowledge"], accounting: ["", "Accounting"], business: ["", "Business"], finance: ["", "Finance & Banking"], economics: ["", "Economics"], history: ["", "History"], civics: ["", "Civics"], geography: ["", "Geography"], admission: ["", "University Admission"], engineering: ["", "Engineering"], medical: ["", "Medical"], unit_ka: ["", "Unit A (Science)"], unit_kha: ["", "Unit B (Arts)"], unit_ga: ["", "Unit C (Commerce)"], unit_gha: ["", "Unit D (Mixed)"], unit_cha: ["", "Fine Arts"], mixed: ["", "Mistake book"], all: ["", "My own test"] },
  schoolBoard: "School battle", playerBoard: "Top players", all: "All subjects", science: "Science Arena", arts: "Culture Arena", kinds: ["All", "Schools", "Colleges"], scoreIs: "score", avgNote: "Institution score = everyone's points ÷ (players + 10). More classmates lift it, and a small school can still beat a big college.",
  points: "points", players: "playing", you: "You", mySchool: "Your school", private: "TSC Student",
  boardEmpty: "A new week and an open field. Let the first name be your school's.",
  lastWinner: "Last week's champion",
  myCard: "Your week", rank: "Rank", schoolRank: "School rank", streak: "Day streak",
  gap: (n) => `Just ${n} more points together and your school climbs one place!`,
  onTop: "Your school is at the top. Hold that place!",
  joinSchool: "Add your school or college, and your points go there", schoolName: "School / college name", save: "Save", saved: "Saved", badSchool: "Please write the full name",
  how: "How to win",
  rules: [
    "Each run has 10 questions, 45 seconds each. A right answer earns 10 points, plus up to 5 for speed.",
    "A wrong answer costs 2.5 points, like −0.25 in an exam. Not sure? Skip it, that costs nothing.",
    "An institution is scored on its players' average. The more classmates play, the more fully that average counts.",
    "Every answer comes with an explanation, so you learn either way.",
    "A week runs Saturday to Friday. The top 3 and everyone from the best school and the best college earn a badge.",
    "Playing costs nothing. The reward is honour: rank, badges and your school's name.",
  ],
  admTitle: "Preparing for university admission?", admBody: "Past admission questions, short exams by topic and a mistake book, all in TSC MCQ.", admCta: "Open TSC MCQ",
  shareText: (s) => (s ? "Three free TSC MCQ exams a day. 10 questions, 8 minutes, your rank at once. Sit one with me." : "TSC MCQ: 10 questions, 8 minutes. See where you stand in the country."),
  copied: "Link copied",
  ready: "Ready?", readyBody: "10 questions, 45 seconds each. A wrong answer costs 2.5, skipping costs nothing. Stay on this page while you play.", start: "Start", next: "Next", finish: "See result",
  right: "Great, correct!", wrong: "Now you know it", late: "Time's up, on to the next", answerIs: "Correct answer", counted: "Counts", practiceRun: "Practice run",
  skip: "Skip", stay: "Stay on this page while you play. Leaving again and again sends the run for a check.", held: "Being checked", challenge: "Challenge a friend", card: "Result card", challengeText: (s, n) => `I scored ${n} in ${s}. Can you beat me on the same 10 questions?`,
  challengeZero: (s) => `These 10 ${s} questions are tough! How many can you get?`, vsIntro: (w) => `${w} has challenged you`, vsBody: (n) => `The same 10 questions. Their score is ${n}, now it's your turn.`, vsFriend: "Your friend", vsOwn: "This is your own challenge. Send the link to a friend.", vsWon: "You won!", vsLost: "Well fought. Go again!", vsTie: "Dead even!", cardLine: (a, b) => `${a} of ${b} correct`, cardFoot: "What will you score?",
  done: "Run complete!", doneGreat: "Brilliantly played!", correct: "Correct", again: "Play again", board: "Leaderboard", review: "All questions and explanations", report: "Something is wrong", reported: "Thanks, we'll check it", noQuestions: "Questions for this subject are being prepared.", enough: "Great work today. Come back tomorrow!",
  honours: "My achievements", honoursBody: "Everything you have achieved on TSC, in one place.", first: "Your first badge is just one run away.", solved: "Correct answers", bestStreak: "Best streak", taughtN: "Students taught",
  hideTitle: "Show my profile to teachers", hideBody: "Verified teachers see only a short name, class, school, district and badges. Never your phone, address or photo.", on: "Visible", off: "Hidden", seeMine: "View profile", share: "Share",
  students: "Find students", studentsBody: "Meet keen and talented students. Their contact details stay private.", search: "Name, school, district or TSC ID", allEditions: "All students", none: "Nobody matches this search", more: "Show more", verifiedOnly: "This page is for verified teachers. It opens as soon as your profile is verified.", toProfile: "Verify my profile",
  studentGone: "This profile isn't visible right now.", msHistory: "MathSprint journey", score: "Score", participant: "Participant", unlock: "Request contact", subjectsOf: "Interested in",
  achievements: "Achievements",
  results: "Results", participants: "Participants", schools: "Schools & colleges", loginToSee: "Log in to see the participants", login: "Log in", findPerson: "Type a name or school", noneYet: "The list for this edition appears here once registration opens.",
  joined: "You took part", people: "people", who: "Who took part",
  warmup: "Warm up before registration opens", warmupCta: "Warm up with TSC MCQ", honourTitle: "What you earn",
  honourList: ["A verifiable certificate in your name", "A permanent badge for this edition on your profile", "A place on the leaderboard with your school's name", "The best three of each group get a month of TSC MCQ Premium, free", "The top three schools and colleges get a letter of congratulation to their head"],
};
export const leagueText = (l: Locale) => (l === "bn" ? bn : en);

/** Badge title and one line below it. `n` arrives already in the reader's numerals. */
export function badgeText(l: Locale, code: string, ref: string | null | undefined, n: string): [string, string] {
  const b = l === "bn", [x = "", y = ""] = (ref ?? "").split(":"), tier = y ? y[0].toUpperCase() + y.slice(1) : "", sub = leagueText(l).subjects[x]?.[0] ?? "TSC MCQ";
  switch (code) {
    case "ms_gold": return [b ? "চ্যাম্পিয়ন" : "Champion", `${sprintName(x)} · ${tier}`];
    case "ms_silver": return [b ? "২য় স্থান" : "2nd place", `${sprintName(x)} · ${tier}`];
    case "ms_bronze": return [b ? "৩য় স্থান" : "3rd place", `${sprintName(x)} · ${tier}`];
    case "ms_cracker": return ["Cracker", `${sprintName(x)} · ${tier}`];
    case "ms_player": return [sprintName(x), b ? "অংশগ্রহণকারী" : "Participant"];
    case "league_gold": return [b ? "সপ্তাহের চ্যাম্পিয়ন" : "Champion of the week", sub];
    case "league_silver": return [b ? "সপ্তাহের ২য়" : "2nd of the week", sub];
    case "league_bronze": return [b ? "সপ্তাহের ৩য়" : "3rd of the week", sub];
    case "school_win": return [b ? "প্রতিষ্ঠানের গর্ব" : "Pride of the school", b ? "বিজয়ী দলের একজন" : "On the winning team"];
    case "all_rounder": return ["All-Rounder", `Sprint ${y} · ${b ? "চারটাই" : "all four"}`];
    case "team_gold": return [b ? "চ্যাম্পিয়ন দল" : "Champion team", sprintName(y)];
    case "team_silver": return [b ? "২য় সেরা দল" : "2nd best team", sprintName(y)];
    case "team_bronze": return [b ? "৩য় সেরা দল" : "3rd best team", sprintName(y)];
    case "solver": return [b ? `${n}+ সঠিক উত্তর` : `${n}+ correct`, "TSC MCQ"];
    case "streak": return [b ? `টানা ${n} দিন` : `${n}-day streak`, b ? "নিয়মিত শেখা" : "Learning every day"];
    case "author": return [b ? "নোট লেখক" : "Note author", b ? `${n}টা প্রকাশিত নোট` : `${n} published`];
    case "ambassador": return ["TSC Ambassador", b ? "TSC-র প্রতিনিধি" : "Represents TSC"];
    case "pioneer": return [b ? "শুরুর সঙ্গী" : "Founding member", b ? "TSC-র প্রথম দিকের সদস্য" : "With TSC from the start"];
    case "taught": return [b ? `${n} জন student পড়িয়েছেন` : `${n} taught`, b ? "TSC-র মাধ্যমে" : "Through TSC"];
    case "double_id": return [b ? "দুই ID যাচাই" : "Both IDs checked", "NID + University ID"];
    case "trust": return [`Trust Score ${n}`, b ? "সেরাদের কাতারে" : "Among the best"];
    case "trials": return [b ? `${n}+ Trial class` : `${n}+ trials`, b ? "সফলভাবে সম্পন্ন" : "Completed"];
    case "loved": return [b ? "Student-দের প্রিয়" : "Loved by students", b ? `${n}টা review` : `${n} reviews`];
    case "certified": return ["TSC Certified", b ? "TSC-র সনদপ্রাপ্ত" : "Certified by TSC"];
    default: return [code, ""];
  }
}
