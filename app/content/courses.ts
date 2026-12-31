// Texts of recorded courses, both languages side by side.
import type { Locale } from "~/i18n";

const bn = {
  metaTitle: "TSC Course: যাচাই করা teacher-এর recorded course | TSC",
  metaDesc: "যাচাই করা teacher-দের recorded course। আগে free ক্লাস দেখো, ভালো লাগলে একবার কিনে নিজের গতিতে শেখো।",
  title: "নিজের গতিতে শেখো", lead: "যাচাই করা teacher-এর ক্লাস, যখন ইচ্ছা, যতবার ইচ্ছা। আগে free ক্লাস দেখে নাও, তারপর সিদ্ধান্ত।",
  find: "Course, teacher বা অধ্যায় খোঁজো", all: "সব বিষয়", none: "এই বিষয়ে course আসছে। অন্য বিষয়গুলো দেখে নাও।", first: "প্রথম course-গুলো তৈরি হচ্ছে",
  firstBody: "Teacher-রা এখন ক্লাস সাজাচ্ছেন। তুমি teacher হলে প্রথম course-টা তোমারই হতে পারে।", teach: "Course বানান", mine: "আমার Course",
  lessons: (n: string) => `${n}টা ক্লাস`, students: (n: string) => `${n} জন student`, free: "Free", freeN: (n: string) => `${n}টা free ক্লাস`, by: "Teacher",
  learn: "যা যা শিখবে", about: "Course সম্পর্কে", content: "ক্লাসের তালিকা", watchFree: "Free ক্লাস দেখো", buy: (p: string) => `${p}-তে ভর্তি হও`, join: "Free-তে ভর্তি হও", pay: "Payment শেষ করো", review: "Payment যাচাই চলছে", go: "ক্লাস শুরু করো", goOn: "যেখানে ছিলে, সেখান থেকে",
  promise: ["একবার কিনলে পুরো course তোমার", "প্রতি মাসে অগ্রগতির report, অভিভাবককে পাঠানো যায়", "TSC-র যাচাই করা teacher"],
  back: (d: string) => `${d} দিনের মধ্যে মত বদলালে পুরো টাকা ফেরত, যদি ২০ শতাংশের কম ক্লাস খুলে থাকো।`, refund: "টাকা ফেরত নাও", refundAsk: "Course-টা বন্ধ হয়ে যাবে আর পুরো টাকা ফেরত যাবে। ঠিক আছে?", refunded: "ফেরতের আবেদন হয়েছে। টাকা তোমার bKash নম্বরে যাবে।",
  reviews: "যারা শিখেছে, তাদের কথা", rate: "তোমার মতামত", rateSend: "মতামত দাও", thanks: "ধন্যবাদ, তোমার মতামত যোগ হয়েছে।", comment: "কোন জিনিসটা সবচেয়ে কাজে লেগেছে?",
  done: "শেষ হয়েছে", markDone: "শেষ করেছি", next: "পরের ক্লাস", prev: "আগের ক্লাস", locked: "ভর্তি হলে খুলবে", lockedBody: "এই ক্লাসটা ভর্তি হওয়া student-দের জন্য।", toCourse: "Course-এর পাতা", openPdf: "PDF খোলো", pdfBody: "প্রতিটা পাতায় তোমার TSC ID থাকবে।", login: "দেখতে login করো", failed: "Video চলছে না। Internet দেখে আবার চেষ্টা করো।", retry: "আবার চেষ্টা", finished: "পুরো course শেষ। দারুণ!",
  myTitle: "আমার Course", myEmpty: "এখনো কোনো course নেই। একটা free ক্লাস দিয়ে শুরু করো।", browse: "Course দেখো", progress: (a: string, b: string) => `${b}টার মধ্যে ${a}টা শেষ`,
  month: "গত ৩০ দিন", monthBody: (n: string, t: string) => `${n}টা ক্লাস, ${t}`, send: "অভিভাবককে পাঠাও", report: (name: string, rows: string) => `${name}-এর পড়ার খবর, গত ৩০ দিন (TSC)\n\n${rows}\n\ntscmmh.bd`,
  h: "ঘণ্টা", m: "মিনিট", notFound: "Course-টা খুঁজে পাওয়া যায়নি", more: "এই teacher-এর course",
};
const en: typeof bn = {
  metaTitle: "TSC Courses: recorded courses by verified teachers | TSC",
  metaDesc: "Recorded courses by verified teachers. Watch the free lessons first, buy once and learn at your own pace.",
  title: "Learn at your own pace", lead: "Lessons by verified teachers, whenever you like, as often as you like. Watch the free ones first, then decide.",
  find: "Find a course, teacher or chapter", all: "All subjects", none: "Courses for this subject are on the way. Have a look at the others.", first: "The first courses are being made",
  firstBody: "Teachers are preparing their lessons now. If you teach, the first one could be yours.", teach: "Make a course", mine: "My courses",
  lessons: (n) => `${n} lessons`, students: (n) => `${n} students`, free: "Free", freeN: (n) => `${n} free lessons`, by: "Teacher",
  learn: "What you will learn", about: "About the course", content: "Lessons", watchFree: "Watch a free lesson", buy: (p) => `Enrol for ${p}`, join: "Enrol for free", pay: "Finish payment", review: "Payment is being checked", go: "Start learning", goOn: "Continue where you stopped",
  promise: ["Buy once, the whole course is yours", "A monthly progress report you can send to a guardian", "A teacher verified by TSC"],
  back: (d) => `Change your mind within ${d} days and get all of it back, if you opened under 20 percent of the lessons.`, refund: "Get a refund", refundAsk: "The course will close and the full amount will be returned. All right?", refunded: "Refund requested. The money goes to your bKash number.",
  reviews: "From those who learned", rate: "Your review", rateSend: "Send review", thanks: "Thank you, your review was added.", comment: "What helped you most?",
  done: "Finished", markDone: "Mark as finished", next: "Next lesson", prev: "Previous lesson", locked: "Opens when you enrol", lockedBody: "This lesson is for enrolled students.", toCourse: "Course page", openPdf: "Open PDF", pdfBody: "Your TSC ID is on every page.", login: "Log in to watch", failed: "The video is not playing. Check your internet and try again.", retry: "Try again", finished: "The whole course is done. Well done!",
  myTitle: "My courses", myEmpty: "No course yet. Start with a free lesson.", browse: "See courses", progress: (a, b) => `${a} of ${b} finished`,
  month: "Last 30 days", monthBody: (n, t) => `${n} lessons, ${t}`, send: "Send to guardian", report: (name, rows) => `${name}'s learning, last 30 days (TSC)\n\n${rows}\n\ntscmmh.bd`,
  h: "h", m: "min", notFound: "This course was not found", more: "Courses by this teacher",
};
export const courseText = (l: Locale) => (l === "bn" ? bn : en);

const tbn = {
  title: "আমার বানানো Course", lead: (p: string) => `একবার ভিডিও করুন, বারবার আয় করুন। প্রতিটা ভর্তিতে ${p}% আপনার।`, verifyFirst: "Course বানাতে আগে profile যাচাই করিয়ে নিন।", verify: "যাচাই করান", add: "নতুন course",
  name: "Course-এর নাম", nameHint: "যেমন: HSC Physics, ভেক্টর পুরো অধ্যায়", about: "কাদের জন্য, কী কী থাকছে", goals: "যা যা শিখবে (প্রতি লাইনে একটা)", subject: "বিষয়", level: "শ্রেণি", price: "দাম (৳)", priceHint: "০ লিখলে free। না হলে ১০০ থেকে ৫,০০০।", youGet: (a: string) => `প্রতি ভর্তিতে আপনি পাবেন ${a}`,
  save: "Save", cancel: "বাতিল", edit: "নাম ও দাম", saved: "Save হয়েছে", savedWait: "Save হয়েছে। Admin দেখে দিলে বদলটা live হবে।",
  status: { draft: "তৈরি হচ্ছে", pending: "যাচাইয়ে আছে", live: "Live", rejected: "বদল দরকার", closed: "ভর্তি বন্ধ" } as Record<string, string>, lessonStatus: { pending: "নতুন", live: "Live", rejected: "বদল দরকার" } as Record<string, string>, waits: "বদল অপেক্ষায়",
  earned: "আয়", waiting: "৩ দিন পর যোগ হবে", students: "Student", lessons: "ক্লাস", addLesson: "ক্লাস যোগ করুন", module: "অধ্যায়", lessonName: "ক্লাসের নাম", kind: "ধরন", kinds: { video: "Video upload", youtube: "YouTube (free ক্লাস)", pdf: "PDF নোট" } as Record<string, string>,
  link: "YouTube link", linkHint: "Unlisted link চলবে। YouTube link যে কেউ copy করতে পারে, তাই এটা শুধু free ক্লাসের জন্য।", file: "File বাছুন", fileHint: "MP4, সর্বোচ্চ ৬০০ MB। ৭২০p-তে রাখলে student-দের data কম লাগে।", pdfHint: "PDF, সর্বোচ্চ ৪০ MB। Student-এর ID প্রতি পাতায় বসে যাবে।", ready: "File তৈরি", freeLesson: "Free ক্লাস, সবাই দেখতে পারবে",
  uploading: (n: string) => `Upload হচ্ছে ${n}%`, stop: "থামান", up: "উপরে", down: "নিচে", remove: "মুছুন", removeAsk: "ক্লাসটা মুছে যাবে। ঠিক আছে?", soldLesson: "Student ভর্তি আছে, তাই live ক্লাস মোছা যায় না। বদলে নতুন file দিন।",
  own: "ভিডিও আর নোট আমার নিজের তৈরি, অন্যের কিছু copy করা নেই।", submit: "যাচাইয়ে পাঠান", need: "পাঠাতে অন্তত ৩টা ক্লাস লাগবে, তার একটা free।", sent: "পাঠানো হয়েছে। Admin দেখে live করবেন।", close: "ভর্তি বন্ধ করুন", reopen: "ভর্তি খুলুন", view: "পাতা দেখুন", payouts: "টাকা তুলুন", noteFrom: "Admin-এর কথা",
  errContact: "ফোন নম্বর, email বা বাইরের link লেখা যাবে না।", errPrice: "দাম ০ অথবা ১০০ থেকে ৫,০০০-এর মধ্যে দিন।", errFill: "সব ঘর পূরণ করুন।", errLink: "YouTube link-টা ঠিক নেই।", errRoom: "Video রাখার জায়গা এখন ভর্তি। TSC জায়গা বাড়াচ্ছে, একটু পরে চেষ্টা করুন।", errFile: "File-টা নেওয়া যায়নি। MP4 file দিয়ে আবার চেষ্টা করুন।", errBig: "File ৬০০ MB-র বেশি। একটু ছোট করে দিন।", err: "কাজটা হয়নি, আবার চেষ্টা করুন।",
  how: ["ক্লাস সাজান, একটা free রাখুন", "TSC যাচাই করে live করে", "ভর্তির ৩ দিন পর টাকা balance-এ"],
  admin: "Course", used: "Video-র জায়গা", sold: "বিক্রি", tsc: "TSC-র অংশ", queue: "অপেক্ষায়", all: "সব", yes: "অনুমোদন", no: "ফেরত পাঠান", why: "কী বদলাতে হবে? Teacher এটা দেখবেন।", watch: "দেখুন", newOne: "নতুন version", empty: "এখন কিছু অপেক্ষায় নেই", was: "আগে", now: "নতুন", checked: "হয়ে গেছে",
};
const ten: typeof tbn = {
  title: "Courses I teach", lead: (p) => `Record once, earn again and again. ${p}% of every enrolment is yours.`, verifyFirst: "Get your profile verified first to make a course.", verify: "Get verified", add: "New course",
  name: "Course name", nameHint: "For example: HSC Physics, the whole vector chapter", about: "Who it is for and what is inside", goals: "What they will learn (one per line)", subject: "Subject", level: "Class", price: "Price (৳)", priceHint: "0 makes it free. Otherwise 100 to 5,000.", youGet: (a) => `You get ${a} for each enrolment`,
  save: "Save", cancel: "Cancel", edit: "Name and price", saved: "Saved", savedWait: "Saved. The change goes live once an admin has read it.",
  status: { draft: "Being made", pending: "In review", live: "Live", rejected: "Needs a change", closed: "Enrolment closed" }, lessonStatus: { pending: "New", live: "Live", rejected: "Needs a change" }, waits: "Change waiting",
  earned: "Earned", waiting: "Added after 3 days", students: "Students", lessons: "Lessons", addLesson: "Add a lesson", module: "Chapter", lessonName: "Lesson name", kind: "Type", kinds: { video: "Video upload", youtube: "YouTube (free lesson)", pdf: "PDF notes" },
  link: "YouTube link", linkHint: "Unlisted links work. Anyone can copy a YouTube link, so it is for free lessons only.", file: "Choose file", fileHint: "MP4, 600 MB at most. 720p saves your students' data.", pdfHint: "PDF, 40 MB at most. The student's ID is put on every page.", ready: "File ready", freeLesson: "Free lesson, open to everyone",
  uploading: (n) => `Uploading ${n}%`, stop: "Stop", up: "Up", down: "Down", remove: "Delete", removeAsk: "The lesson will be deleted. All right?", soldLesson: "Students are enrolled, so a live lesson cannot be deleted. Put a new file in its place.",
  own: "The videos and notes are my own work, nothing is copied.", submit: "Send for review", need: "You need at least 3 lessons, one of them free.", sent: "Sent. An admin will look and open it.", close: "Close enrolment", reopen: "Open enrolment", view: "See the page", payouts: "Withdraw", noteFrom: "From the admin",
  errContact: "Phone numbers, e-mails and outside links are not allowed.", errPrice: "The price must be 0, or 100 to 5,000.", errFill: "Fill in every field.", errLink: "That YouTube link is not right.", errRoom: "The video space is full just now. TSC is adding room, try again a little later.", errFile: "The file was not accepted. Try again with an MP4.", errBig: "The file is over 600 MB. Make it a little smaller.", err: "That did not work, try again.",
  how: ["Arrange the lessons, keep one free", "TSC checks it and opens it", "Money in your balance 3 days after enrolment"],
  admin: "Courses", used: "Video space", sold: "Sales", tsc: "TSC share", queue: "Waiting", all: "All", yes: "Approve", no: "Send back", why: "What should change? The teacher will see this.", watch: "Watch", newOne: "New version", empty: "Nothing is waiting", was: "Before", now: "New", checked: "Done",
};
export const teachText = (l: Locale) => (l === "bn" ? tbn : ten);
