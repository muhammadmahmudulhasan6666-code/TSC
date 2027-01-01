// Texts of the school against school boards: the Champions page and the Sprint pages.
const bn = {
  title: "বাংলাদেশের সেরা স্কুল, সেরা কলেজ", eyebrow: "Sprint Champions",
  lead: "একা কেউ জেতে না, জেতে পুরো প্রতিষ্ঠান। তুমি পরীক্ষা দাও, তোমার নম্বর যোগ হয় তোমার স্কুল বা কলেজের গড়ে।",
  metaDesc: "MathSprint আর TSC Sprint-এর সেরা স্কুল ও সেরা কলেজ। সবার নম্বরের গড় থেকে ১ম, ২য়, ৩য়। অংশ নেওয়া free।",
  school: "স্কুল", college: "কলেজ", first: "১ম", second: "২য়", third: "৩য়", average: "গড়", score: "স্কোর", took: "জন পরীক্ষা দিয়েছে", joined: "জন নাম লিখিয়েছে",
  how: "ফল কীভাবে হয়",
  steps: [
    ["নিজের প্রতিষ্ঠান বেছে নাও", "Registration-এর সময় তালিকা থেকে স্কুল বা কলেজ বাছো। বানান যেমনই হোক, এক স্কুলের সবাই এক দলেই থাকে।"],
    ["সবাই নিজের পরীক্ষা দাও", "একই দিনে, একই সময়ে, নিজের ফোন থেকে। ১০টা প্রশ্ন, প্রতিটায় ৬০ সেকেন্ড।"],
    ["সবার নম্বর এক হয়", "প্রত্যেকের নম্বর ১০০-তে নেওয়া হয়, তারপর সব যোগ করে (পরীক্ষার্থী + ৫) দিয়ে ভাগ। সহপাঠী যত বেশি, গড়টা তত পুরো গোনা হয়।"],
    ["১ম, ২য়, ৩য়", "কমপক্ষে ৫ জন পরীক্ষা দিলে প্রতিষ্ঠান স্থান পায়। বিজয়ীদের নাম এই পাতায় সবসময় থাকবে।"],
  ] as [string, string][],
  levels: "Class ১০ পর্যন্ত স্কুলের লড়াইয়ে, HSC কলেজের লড়াইয়ে। “স্কুল ও কলেজ” হলে class অনুযায়ী ভাগ হয়।",
  tryIt: "নিজেই হিসাব করে দেখো", howMany: "কয়জন পরীক্ষা দেবে", avgWill: "তাদের গড় নম্বর", yours: "প্রতিষ্ঠানের স্কোর", moreHelp: (n: string, s: string) => `আরও ${n} জন একই রকম দিলে স্কোর হবে ${s}`, under: "স্থান পেতে কমপক্ষে ৫ জন লাগবে",
  empty: "প্রথম চ্যাম্পিয়নের জায়গাটা এখনো খালি। নামটা তোমার প্রতিষ্ঠানের হোক।", emptyEdition: "এই আসরে কোনো প্রতিষ্ঠান থেকে ৫ জন পরীক্ষা দেয়নি, তাই দলের স্থান দেওয়া হয়নি।",
  next: "সামনের আসর", regFrom: "Registration শুরু", examAt: "পরীক্ষা", see: "বিস্তারিত দেখো", all: "সব প্রতিষ্ঠানের তালিকা", weekly: "প্রতি সপ্তাহের লড়াই", weeklyBody: "পরীক্ষার দিনের অপেক্ষা না করে আজই Quiz Vault-এ নিজের প্রতিষ্ঠানকে তুলে ধরো।", weeklyCta: "Quiz Vault খেলো",
  mine: "তোমার প্রতিষ্ঠান", need: (n: string) => `আর ${n} জন সহপাঠী এলেই তোমাদের প্রতিষ্ঠান লড়াইয়ে নামবে`, ready: "তোমাদের দল তৈরি। যত জন বাড়বে, স্কোর তত উপরে।", invite: "সহপাঠীদের ডাকো", copied: "Link copy হয়েছে",
  share: (s: string, e: string) => `${s}-এর হয়ে ${e}-এ নাম লিখিয়েছি। কমপক্ষে ৫ জন লাগবে, তুমিও এসো। অংশ নেওয়া free।`,
  before: "কোন প্রতিষ্ঠান থেকে কতজন আসছে। পরীক্ষার পর এখানেই ফল।", noneYet: "এখনো কেউ নাম লেখায়নি। প্রথম নামটা তোমার প্রতিষ্ঠানের হোক।", unranked: "স্থান পায়নি (৫ জনের কম)",
  home: "এখন সবার উপরে", homeCta: "সব চ্যাম্পিয়ন দেখো", sureTitle: "তোমার প্রতিষ্ঠানটা কোনটা?", sureBody: "এই নামে একাধিক প্রতিষ্ঠান থাকতে পারে। তালিকা থেকে বেছে দিলে সহপাঠীদের সাথে এক দলে থাকবে।",
};
type T = typeof bn;
const en: T = {
  title: "Bangladesh's best schools and colleges", eyebrow: "Sprint Champions",
  lead: "Nobody wins alone: the whole school does. You sit the exam, and your marks go into your school's or college's average.",
  metaDesc: "The best schools and colleges of MathSprint and the TSC Sprints, placed by everyone's average marks. Free to enter.",
  school: "Schools", college: "Colleges", first: "1st", second: "2nd", third: "3rd", average: "Average", score: "Score", took: "sat the exam", joined: "signed up",
  how: "How the result is made",
  steps: [
    ["Pick your school", "Choose your school or college from the list when you register. However it is spelled, one school is one team."],
    ["Everyone sits their own exam", "Same day, same time, on your own phone. Ten questions, 60 seconds each."],
    ["All marks become one", "Each person's marks are taken out of 100, added up and divided by (examinees + 5). The more classmates, the more fully the average counts."],
    ["1st, 2nd, 3rd", "A school is placed when at least 5 of its students sit the exam. The winners' names stay on this page for good."],
  ],
  levels: "Up to class 10 plays for the schools, HSC for the colleges. A “school & college” is split by class.",
  tryIt: "Work it out yourself", howMany: "How many will sit it", avgWill: "Their average marks", yours: "The school's score", moreHelp: (n, s) => `${n} more doing as well makes it ${s}`, under: "At least 5 are needed for a place",
  empty: "The first champion's place is still open. Let the name be your school's.", emptyEdition: "No school had 5 students sit this edition, so no team places were given.",
  next: "Coming up", regFrom: "Registration opens", examAt: "Exam", see: "See details", all: "All schools in this edition", weekly: "A battle every week", weeklyBody: "No need to wait for exam day: lift your school in the Quiz Vault today.", weeklyCta: "Play the Quiz Vault",
  mine: "Your school", need: (n) => `${n} more classmates and your school is in the contest`, ready: "Your team is ready. Everyone who joins lifts the score.", invite: "Call your classmates", copied: "Link copied",
  share: (s, e) => `I've signed up for ${e} for ${s}. We need at least 5, come and join. It's free.`,
  before: "How many are coming from each school. The results appear here after the exam.", noneYet: "Nobody has signed up yet. Let the first name be your school's.", unranked: "Not placed (fewer than 5)",
  home: "On top right now", homeCta: "See all champions", sureTitle: "Which one is your school?", sureBody: "More than one school may have this name. Pick yours from the list and you'll be on one team with your classmates.",
};
export const champText = (l: "bn" | "en") => (l === "bn" ? bn : en);
