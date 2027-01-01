// What TSC gives each kind of member, for the home page. `free` marks what costs nothing.
import type { Locale } from "~/i18n";

/** Names of the drawings in components/home/benefits.tsx. */
export type Art = "solve" | "exam" | "model" | "quiz" | "sprint" | "book" | "note" | "ask" | "free" | "course" | "talk" | "teacher" | "trial" | "post" | "match" | "report" | "help" | "profile" | "money" | "make" | "sell" | "boost" | "page" | "gift" | "paper";
type Item = [title: string, body: string, to: string, free: boolean, art: Art];
export type RoleKey = "student" | "guardian" | "teacher";
interface Text { title: string; body: string; free: string; paid: string; roles: Record<RoleKey, { tab: string; cta: string; to: string; items: Item[] }> }
const bn: Text = {
  title: "TSC-তে তোমার জন্য যা আছে", body: "বেশির ভাগই free। যেটা দরকার সেটায় চাপ দাও, সোজা সেখানেই পৌঁছে যাবে।", free: "Free", paid: "Premium",
  roles: {
    student: { tab: "Student", cta: "Free account খোলো", to: "/register", items: [
      ["TSCI Solve", "প্রশ্নের ছবি দাও, ধাপে ধাপে সমাধান নাও। কোন ধাপ কেন, সেটাও বুঝিয়ে দেবে।", "/solve", true, "solve"],
      ["TSC MCQ", "বিষয় আর topic বেছে ১০ প্রশ্নের পরীক্ষা। সাথে সাথে rank আর ব্যাখ্যা। প্রতিদিন ৩টা free।", "/mcq", true, "exam"],
      ["Model Test", "আসল ভর্তি পরীক্ষার মতো পুরো প্রশ্নপত্র আর সময়। পরীক্ষার হলে গিয়ে আর নতুন কিছু লাগবে না।", "/mcq/model", false, "model"],
      ["MathSprint", "সারা দেশের সাথে ১০ মিনিটের লড়াই। সবার জন্য certificate আর rank।", "/mathsprint", true, "sprint"],
      ["Preparation Companion", "Sprint-এর প্রস্তুতির বই। প্রতিটা প্রশ্নের সমাধান আর MMH Trick সহ, শুরুর ১০টা free।", "/companions", false, "book"],
      ["MyNotes", "ভালো student আর teacher-দের গোছানো নোট। আগে কয়েক পাতা দেখো, তারপর নাও।", "/mynotes", false, "note"],
      ["জ্ঞান পিপাসা", "যে নোটটা কোথাও পাচ্ছ না, সেটা চেয়ে নাও। TSC বানিয়ে দেবে।", "/knowledge", false, "ask"],
      ["Free Materials", "সূত্রের পাতা, নোট আর ভিডিও, যখন দরকার তখনই।", "/free-materials", true, "free"],
      ["TSC Course", "যাচাই করা teacher-এর ক্লাস। আগে free ক্লাস দেখো, ভালো লাগলে তবেই নাও।", "/courses", false, "course"],
      ["আলাপ-সালাপ", "পড়াশোনা নিয়ে প্রশ্ন করো, অন্যকে সাহায্য করো। প্রতিটা লেখা আগে দেখে নেওয়া হয়।", "/alap-salap", true, "talk"],
      ["Referral", "বন্ধুকে আনো, তোমার জন্য voucher।", "/dashboard/referral", true, "gift"],
    ] },
    guardian: { tab: "অভিভাবক", cta: "Teacher খুঁজুন", to: "/teachers", items: [
      ["যাচাই করা teacher", "পরিচয়পত্র দেখে যাচাই। Trust Score মিলিয়ে নিশ্চিন্তে তুলনা করুন।", "/teachers", true, "teacher"],
      ["Smart Match", "সময় কম? চাহিদাটা বলুন, মানানসই teacher আমরাই খুঁজে দেব। না পেলে পুরো টাকা ফেরত।", "/smart-match", false, "match"],
      ["Tuition Post", "কী লাগবে লিখে দিন, আগ্রহী teacher নিজেই সাড়া দেবেন।", "/tuition-posts", true, "post"],
      ["Trial class", "আগে একদিন পড়ুক, সন্তানের ভালো লাগলে তবেই শুরু।", "/dashboard/trials", true, "trial"],
      ["মাসের অগ্রগতি", "সন্তান কী শিখল আর কোথায় আটকাচ্ছে, সেই report এক চাপে আপনার WhatsApp-এ।", "/dashboard/mcq?tab=report", true, "report"],
      ["পাশে একজন মানুষ", "যেকোনো প্রশ্নে লিখুন, উত্তর দেবেন একজন মানুষ।", "/support", true, "help"],
    ] },
    teacher: { tab: "Teacher", cta: "Teacher হিসেবে যোগ দিন", to: "/register?role=teacher", items: [
      ["নিজের profile", "এক পাতায় আপনার পরিচয়, অভিজ্ঞতা আর review। Link-টা যেকোনো জায়গায় দিন।", "/dashboard/profile", true, "profile"],
      ["নতুন tuition", "Tuition Post দেখে নিজেই সাড়া দিন। বেতন থেকে TSC কিছুই কাটে না।", "/tuition-posts", true, "post"],
      ["নিজের নামে পরীক্ষা", "নিজের নাম আর logo দিয়ে পরীক্ষা নিন। প্রশ্ন, খাতা দেখা আর ফল সব TSC-র হাতে।", "/dashboard/exams", false, "paper"],
      ["Course বানান", "একবার ভিডিও করুন, প্রতিটা ভর্তির ৭০% আপনার।", "/dashboard/teaching", true, "make"],
      ["নোট বিক্রি", "নিজের লেখা নোট দিন। প্রতি বিক্রির ৭০% আপনার।", "/dashboard/selling", true, "sell"],
      ["TSC Pro", "নতুন tuition-এর খবর সবার আগে, সাথে প্রতি মাসে একটা Boost। প্রথম মাস free।", "/dashboard/pro", false, "boost"],
      ["Premium Portfolio", "নিজের website-এর মতো একটা পাতা, যেখানে student সরাসরি আপনাকে খুঁজে পায়।", "/dashboard/portfolio", false, "page"],
      ["আয়ের হিসাব", "কোথা থেকে কত এল আর কত তুলতে পারবেন, সব খোলা।", "/dashboard/selling", true, "money"],
    ] },
  },
};
const en: Text = {
  title: "What TSC has for you", body: "Most of it is free. Tap what you need and you are there.", free: "Free", paid: "Premium",
  roles: {
    student: { tab: "Student", cta: "Open a free account", to: "/register", items: [
      ["TSCI Solve", "Send a photo of a question and get it solved step by step, with the reason for each step.", "/solve", true, "solve"],
      ["TSC MCQ", "Pick a subject and topic, sit 10 questions, see your rank and explanations at once. Three free a day.", "/mcq", true, "exam"],
      ["Model Test", "A full paper with the real admission exam's time, so the exam hall holds no surprises.", "/mcq/model", false, "model"],
      ["MathSprint", "Ten minutes against the whole country, with a certificate and rank for everyone.", "/mathsprint", true, "sprint"],
      ["Preparation Companion", "Practice books for the Sprints with full solutions and MMH Tricks. The first 10 questions are free.", "/companions", false, "book"],
      ["MyNotes", "Well-kept notes by good students and teachers. Look at some pages first.", "/mynotes", false, "note"],
      ["Knowledge Thirst", "Cannot find the note you need? Ask, and TSC makes it.", "/knowledge", false, "ask"],
      ["Free Materials", "Formula sheets, notes and videos, whenever you need them.", "/free-materials", true, "free"],
      ["TSC Course", "Lessons by verified teachers. Watch the free ones and enrol only if you like them.", "/courses", false, "course"],
      ["Alap-Salap", "Ask about your studies and help others. Every post is checked first.", "/alap-salap", true, "talk"],
      ["Referral", "Bring a friend and get a voucher.", "/dashboard/referral", true, "gift"],
    ] },
    guardian: { tab: "Guardian", cta: "Find a teacher", to: "/teachers", items: [
      ["Verified teachers", "Their ID is checked. Compare them calmly by Trust Score.", "/teachers", true, "teacher"],
      ["Smart Match", "Short of time? Tell us what you need and we find the teacher. Full refund if we cannot.", "/smart-match", false, "match"],
      ["Tuition Post", "Write what you need and interested teachers come to you.", "/tuition-posts", true, "post"],
      ["Trial class", "Let your child try one class first and start only if it feels right.", "/dashboard/trials", true, "trial"],
      ["Monthly progress", "What your child learned and where they get stuck, on your WhatsApp in one tap.", "/dashboard/mcq?tab=report", true, "report"],
      ["A person beside you", "Write to us with any question. A person answers.", "/support", true, "help"],
    ] },
    teacher: { tab: "Teacher", cta: "Join as a teacher", to: "/register?role=teacher", items: [
      ["Your own profile", "Who you are, your experience and reviews on one page. Share the link anywhere.", "/dashboard/profile", true, "profile"],
      ["New tuitions", "Look through Tuition Posts and raise your hand. TSC takes nothing from your pay.", "/tuition-posts", true, "post"],
      ["Exams in your name", "Give exams with your own name and logo. Questions, marking and results are on us.", "/dashboard/exams", false, "paper"],
      ["Make a course", "Record once and keep 70% of every enrolment.", "/dashboard/teaching", true, "make"],
      ["Sell notes", "Put up notes you wrote and keep 70% of each sale.", "/dashboard/selling", true, "sell"],
      ["TSC Pro", "Hear of new tuitions first, with a Boost every month. The first month is free.", "/dashboard/pro", false, "boost"],
      ["Premium Portfolio", "A page like your own website, where students find you directly.", "/dashboard/portfolio", false, "page"],
      ["Your earnings", "What came from where and how much you can take out, all in the open.", "/dashboard/selling", true, "money"],
    ] },
  },
};
export const benefitText = (l: Locale) => (l === "bn" ? bn : en);
