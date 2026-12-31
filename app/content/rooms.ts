import type { Locale } from "~/i18n";

const bn = {
  title: "আড্ডা ঘর", lead: "নিজের মতো মানুষদের সাথে পড়ার আলাপ।", login: "Log in করে ঢোকো", verify: "Profile verified হলে teacher-দের ঘর খুলে যাবে।",
  names: { ssc: ["SSC আড্ডা", "Class ৯ আর ১০-এর পড়া, প্রশ্ন আর পরীক্ষা"], hsc: ["HSC আড্ডা", "একাদশ আর দ্বাদশের পড়ার সঙ্গী এখানে"], admission: ["ভর্তিযুদ্ধ", "University, medical আর engineering-এর প্রস্তুতি"], teachers: ["Teacher-দের ঘর", "পড়ানোর কৌশল আর অভিজ্ঞতা, শুধু verified teacher-দের জন্য"] } as Record<string, [string, string]>,
  today: (n: string) => `আজ ${n}টা বার্তা`, write: "কিছু লেখো", send: "পাঠাও", empty: "প্রথম কথাটা তুমিই বলো।", older: "আগের বার্তা", reply: "উত্তর", report: "Report", remove: "মুছো", hidden: "TSC সদস্য", admin: "Admin", cancel: "বাতিল",
  reported: "ধন্যবাদ। Admin দেখবেন।", removed: "মুছে গেছে", rules: "সবাই সবাইকে সম্মান করি। ফোন নম্বর আর link এখানে যায় না, এতে সবাই নিরাপদ থাকে।",
  err: { contact: "ফোন নম্বর, email বা link ছাড়া লেখো।", rude: "একটু সুন্দর ভাষায় লেখো।", secret: "Password, OTP বা NID কাউকে দেওয়া যাবে না।", fast: "একটু থেমে আবার লেখো।", muted: "তোমার লেখা আপাতত বন্ধ আছে।", any: "যায়নি, আবার চেষ্টা করো।" },
  mutedTill: (d: string) => `${d} পর্যন্ত শুধু পড়তে পারবে।`,
};
const en: typeof bn = {
  title: "Rooms", lead: "Talk about study with people like you.", login: "Log in to enter", verify: "The teachers' room opens once your profile is verified.",
  names: { ssc: ["SSC room", "Lessons, questions and exams of class 9 and 10"], hsc: ["HSC room", "Study company for class 11 and 12"], admission: ["Admission room", "Getting ready for university, medical and engineering"], teachers: ["Teachers' room", "Teaching ideas and experience, for verified teachers only"] },
  today: (n) => `${n} messages today`, write: "Write something", send: "Send", empty: "Say the first word.", older: "Earlier messages", reply: "Reply", report: "Report", remove: "Remove", hidden: "TSC member", admin: "Admin", cancel: "Cancel",
  reported: "Thank you. An admin will look.", removed: "Removed", rules: "We respect one another. Phone numbers and links stay out, so everyone is safe.",
  err: { contact: "Please write without phone, email or links.", rude: "Please put it kindly.", secret: "Never share a password, OTP or NID.", fast: "Take a breath, then write again.", muted: "You cannot write for now.", any: "Not sent. Please try again." },
  mutedTill: (d) => `You can only read until ${d}.`,
};
export const roomText = (l: Locale) => (l === "bn" ? bn : en);
