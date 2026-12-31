// What TSC gives each kind of member, for the home page. `free` marks what costs nothing.
import type { Locale } from "~/i18n";

type Item = [title: string, body: string, to: string, free: boolean];
export type RoleKey = "student" | "guardian" | "teacher";
interface Text { title: string; body: string; free: string; paid: string; roles: Record<RoleKey, { tab: string; cta: string; to: string; items: Item[] }> }
const bn: Text = {
  title: "TSC-তে তোমার জন্য যা আছে", body: "বেশির ভাগই free। যখন আরও দরকার, তখন premium।", free: "Free", paid: "Premium",
  roles: {
    student: { tab: "Student", cta: "Free account খোলো", to: "/register", items: [
      ["প্রতিদিন free MCQ পরীক্ষা", "১০টা প্রশ্ন, সাথে rank আর ব্যাখ্যা। পড়া কতটা হলো, ৮ মিনিটেই বোঝা যায়।", "/mcq", true],
      ["Quiz Vault", "নিজের স্কুল বা কলেজের হয়ে খেলো, নামটা সবার উপরে তোলো।", "/league", true],
      ["Free Materials", "নোট আর ভিডিও, যখন দরকার তখনই।", "/free-materials", true],
      ["TSC Course", "যাচাই করা teacher-এর ক্লাস। আগে free ক্লাস দেখো, তারপর সিদ্ধান্ত।", "/courses", false],
      ["MCQ Premium", "যত খুশি পরীক্ষা, ভুলের খাতা আর দুর্বল topic-এর হিসাব।", "/mcq#premium", false],
      ["MyNotes", "ভালো student আর teacher-দের গোছানো নোট।", "/mynotes", false],
    ] },
    guardian: { tab: "অভিভাবক", cta: "Teacher খুঁজুন", to: "/teachers", items: [
      ["যাচাই করা teacher", "কাগজপত্র দেখে যাচাই। Trust Score দেখেই তুলনা করা যায়।", "/teachers", true],
      ["Trial class", "TSC-র কোনো ফি ছাড়াই trial ঠিক করুন, পছন্দ হলে তারপর শুরু।", "/teachers", true],
      ["Tuition Post", "কী লাগবে লিখে দিন, আগ্রহী teacher নিজেই সাড়া দেবেন।", "/tuition-posts", true],
      ["Smart Match", "আপনার চাহিদা মিলিয়ে TSC নিজে teacher খুঁজে দেয়।", "/smart-match", false],
      ["মাসের অগ্রগতি", "Course-এ সন্তান কতটা এগোল, সেই report এক চাপে আপনার WhatsApp-এ।", "/courses", true],
      ["সরাসরি কথা বলা", "যেকোনো প্রশ্নে admin-কে WhatsApp-এ পাবেন।", "/support", true],
    ] },
    teacher: { tab: "Teacher", cta: "Teacher হিসেবে যোগ দিন", to: "/register?role=teacher", items: [
      ["নিজের profile", "এক পাতায় আপনার পরিচয়, অভিজ্ঞতা আর review। Link-টা যেকোনো জায়গায় দিন।", "/for-teachers", true],
      ["০% commission", "Tuition-এর বেতন পুরোটাই আপনার।", "/pricing", true],
      ["নতুন tuition", "Tuition Post দেখে নিজেই সাড়া দিন।", "/tuition-posts", true],
      ["Course বানান", "একবার ভিডিও করুন, প্রতিটা ভর্তিতে আয় করুন।", "/dashboard/teaching", true],
      ["নোট বিক্রি", "নিজের তৈরি নোট MyNotes-এ দিন, বিক্রির বড় অংশ আপনার।", "/dashboard/selling", true],
      ["Profile Boost", "Search-এ সামনে থাকুন, আরও student-এর চোখে পড়ুন।", "/pricing", false],
    ] },
  },
};
const en: Text = {
  title: "What TSC has for you", body: "Most of it is free. Premium is there when you need more.", free: "Free", paid: "Premium",
  roles: {
    student: { tab: "Student", cta: "Open a free account", to: "/register", items: [
      ["Free MCQ exams every day", "10 questions with a rank and explanations. See how much you know in 8 minutes.", "/mcq", true],
      ["Quiz Vault", "Play for your school or college and lift its name to the top.", "/league", true],
      ["Free Materials", "Notes and videos, whenever you need them.", "/free-materials", true],
      ["TSC Course", "Lessons by verified teachers. Watch the free ones first, then decide.", "/courses", false],
      ["MCQ Premium", "As many exams as you like, a mistake book and your weak topics.", "/mcq#premium", false],
      ["MyNotes", "Well-kept notes by good students and teachers.", "/mynotes", false],
    ] },
    guardian: { tab: "Guardian", cta: "Find a teacher", to: "/teachers", items: [
      ["Verified teachers", "Papers are checked. Compare them by Trust Score.", "/teachers", true],
      ["Trial class", "Arrange a trial with no TSC fee and start only if you like it.", "/teachers", true],
      ["Tuition Post", "Write what you need and interested teachers come to you.", "/tuition-posts", true],
      ["Smart Match", "TSC finds a teacher for you, matched to your needs.", "/smart-match", false],
      ["Monthly progress", "How far your child got in a course, sent to your WhatsApp in one tap.", "/courses", true],
      ["Talk to us", "Reach the admin on WhatsApp with any question.", "/support", true],
    ] },
    teacher: { tab: "Teacher", cta: "Join as a teacher", to: "/register?role=teacher", items: [
      ["Your own profile", "Who you are, your experience and reviews on one page. Share the link anywhere.", "/for-teachers", true],
      ["0% commission", "Your tuition pay is all yours.", "/pricing", true],
      ["New tuitions", "Look through Tuition Posts and raise your hand.", "/tuition-posts", true],
      ["Make a course", "Record once, earn from every enrolment.", "/dashboard/teaching", true],
      ["Sell notes", "Put your own notes on MyNotes and keep the larger share.", "/dashboard/selling", true],
      ["Profile Boost", "Stay near the top of search and be seen by more students.", "/pricing", false],
    ] },
  },
};
export const benefitText = (l: Locale) => (l === "bn" ? bn : en);
