// Public information & policy pages (bilingual). Prices are NOT written here — the pricing page reads them live.
// Policies are drafts written from ADR 0001; Mahmud approves the final wording (ROADMAP F).

export type Block =
  | { h: string; p?: string; list?: string[] }
  | { faq: [string, string][] };

export interface InfoPage {
  title: string;
  description: string;
  eyebrow: string;
  lead: string;
  blocks: Block[];
  updated?: string;
}

type Bi = { bn: InfoPage; en: InfoPage };

export const PAGES: Record<string, Bi> = {
  "how-it-works": {
    bn: {
      title: "কীভাবে কাজ করে | TSC",
      description: "TSC-তে verified teacher খোঁজা, যোগাযোগ, free trial আর Smart Match, ধাপে ধাপে।",
      eyebrow: "৩ ধাপে সঠিক teacher",
      lead: "খোঁজা free, Tuition Post free, Trial class free। নম্বর Unlock বা Smart Match-এর মতো বাড়তি সেবায় নির্দিষ্ট ফি, ফেরতের নিশ্চয়তাসহ।",
      blocks: [
        { h: "১. খুঁজুন বা Post দিন", p: "Teacher খুঁজুন পাতায় এলাকা, subject, university আর বাজেট দিয়ে filter করুন। প্রতিটা teacher-কে TSC যাচাই করেছে, কোন ID দিয়ে তা Trust Score-এ দেখবেন। অথবা free Tuition Post দিন, আগ্রহী teacher-রা নিজেরাই hand raise করবেন।" },
        { h: "২. যোগাযোগ করুন", p: "পছন্দের teacher-এর নম্বর ৳৯০-তে Unlock করুন। Teacher Accept করলে দুজনের নম্বর দুজনের কাছে খুলে যায়; Reject করলে বা ৭২ ঘণ্টায় উত্তর না দিলে পুরো টাকা ফেরত। চাইলে Smart Match নিন। TSC নিজেই একজন dedicated teacher বেছে দেবে।" },
        { h: "৩. Free Trial, তারপর পড়াশোনা", p: "যোগাযোগ হলে free trial class book করুন। ক্লাসের পর দুই পক্ষই জানান ক্লাস হয়েছে কিনা। তারপর review দিন। মাসিক বেতন সরাসরি teacher-কে দেবেন; TSC কোনো commission নেয় না।" },
        { h: "Teacher-দের জন্য", list: ["Free signup, verification আর profile", "Tuition Post-এ free hand raise", "০% commission: বেতনের পুরোটাই আপনার", "চাইলে Profile Boost বা Premium Portfolio"] },
      ],
    },
    en: {
      title: "How it works | TSC",
      description: "Finding verified teachers, getting in touch, free trials and Smart Match on TSC, step by step.",
      eyebrow: "The right teacher in 3 steps",
      lead: "Searching is free, tuition posts are free, trial classes are free. Only optional services like a number unlock or Smart Match carry a small fee, with a refund guarantee.",
      blocks: [
        { h: "1. Search or post", p: "Filter teachers by area, subject, university and budget. TSC checks every teacher, and the Trust Score shows which ID was checked. Or post your need for free and interested teachers will raise their hand." },
        { h: "2. Get in touch", p: "Unlock a teacher's number for ৳90. If the teacher accepts, both numbers are revealed; if they decline or don't reply within 72 hours, you get a full refund. Or choose Smart Match and TSC hand-picks a dedicated teacher for you." },
        { h: "3. Free trial, then classes", p: "Once connected, book a free trial class. Afterwards both sides confirm it happened, then you review. You pay the monthly fee directly to the teacher. TSC takes no commission." },
        { h: "For teachers", list: ["Free sign-up, verification and profile", "Free hand-raises on tuition posts", "0% commission: the full fee is yours", "Optional Profile Boost or Premium Portfolio"] },
      ],
    },
  },
  "for-students": {
    bn: {
      title: "Student-দের জন্য | TSC",
      description: "Verified teacher, free trial, MathSprint, MyNotes আর free materials: student-দের জন্য TSC-তে যা আছে।",
      eyebrow: "Student",
      lead: "ভালো teacher খোঁজা, প্রতিদিনের পরীক্ষা, নোট, ক্লাস। পড়ার জন্য যা লাগে, সব এক জায়গায়।",
      blocks: [
        { h: "যা পাচ্ছেন", list: ["TSC-র যাচাই করা teacher", "যোগাযোগের পর free trial class, তারপর সিদ্ধান্ত", "TSC MCQ: প্রতিদিন free পরীক্ষা, সাথে rank আর ভুলের ব্যাখ্যা", "Quiz Vault আর স্কুল-কলেজ Sprint: নিজের প্রতিষ্ঠানকে জেতানোর সুযোগ", "MathSprint: অনলাইন গণিত প্রতিযোগিতা, certificate সহ", "TSC Course: আগে free ক্লাস দেখো, তারপর সিদ্ধান্ত", "MyNotes-এ topper-দের নোট, Free Materials-এ free শিট ও সমাধান", "আলাপ-সালাপ community আর 1-click support"] },
        { h: "নিরাপত্তা", p: "আপনার নম্বর আপনার নিয়ন্ত্রণে: দেখা যাবে শুধু আপনি যোগাযোগ শুরু করলে। আর যেকোনো দরকারে WhatsApp-এ সরাসরি admin।" },
      ],
    },
    en: {
      title: "For students | TSC",
      description: "Verified teachers, free trials, MathSprint, MyNotes and free materials: what TSC offers students.",
      eyebrow: "Students",
      lead: "From finding a great teacher to exam prep, all in one place.",
      blocks: [
        { h: "What you get", list: ["Teachers checked by TSC", "A free trial class once connected, before you decide", "TSC MCQ: free exams every day, with a rank and every mistake explained", "Quiz Vault and the school and college Sprint: a chance to win it for your school", "MathSprint: an online maths contest, with certificates", "TSC Course: watch the free lessons first, then decide", "MyNotes: toppers' notes; Free Materials, free sheets and solutions", "Alap-Salap community and 1-click support"] },
        { h: "Safety", p: "You control your number: it is shown only when you start a connection yourself. And the admin is one WhatsApp tap away." },
      ],
    },
  },
  "for-guardians": {
    bn: {
      title: "অভিভাবকদের জন্য | TSC",
      description: "সন্তানের জন্য নিরাপদ, যাচাই করা teacher, free trial, Smart Match আর স্বচ্ছ ফি।",
      eyebrow: "অভিভাবক",
      lead: "সন্তানের পড়াশোনায় বিশ্বাসই আসল, তাই TSC-র প্রতিটা teacher যাচাই করা, আর প্রতিটা ফি ফেরতযোগ্য যতক্ষণ না সেবা পান।",
      blocks: [
        { h: "কেন TSC", list: ["ID যাচাই, profile-এ review আর Trust Score", "বাসায় আসার আগে free trial", "Smart Match: চাহিদা জানান, TSC নিজে বেছে দেবে", "বেতন সরাসরি teacher-কে দেবেন", "স্বচ্ছ ফি, শুরুতেই পুরোটা জানা"] },
        { h: "আমরা পাশে আছি", p: "Trial বা teacher নিয়ে যা-ই বলতে চান, admin নিজে শোনেন। WhatsApp-এ বা 1-click support-এ জানান, আমরা call করব।" },
      ],
    },
    en: {
      title: "For guardians | TSC",
      description: "Safe, verified teachers for your child: free trials, Smart Match and transparent fees.",
      eyebrow: "Guardians",
      lead: "Trust is everything in your child's education, so every TSC teacher is verified, and every fee is refundable until you get the service.",
      blocks: [
        { h: "Why TSC", list: ["ID checks, reviews and a Trust Score", "A free trial before regular classes", "Smart Match: tell us your needs, TSC picks the teacher", "You pay the teacher directly", "Clear fees, all known upfront"] },
        { h: "We are here for you", p: "Whatever you want to tell us about a trial or teacher, an admin listens personally. Message us on WhatsApp or 1-click support and we'll call you." },
      ],
    },
  },
  "for-teachers": {
    bn: {
      title: "Teacher-দের জন্য | TSC",
      description: "০% commission, free profile আর verification, Tuition Post-এ hand raise, MyNotes-এ নোট বিক্রি।",
      eyebrow: "Teacher",
      lead: "আপনার দক্ষতাকে সঠিক student-এর কাছে পৌঁছে দিন, কোনো commission ছাড়াই।",
      blocks: [
        { h: "যা পাচ্ছেন", list: ["Free profile, verification আর search-এ জায়গা", "এলাকার নতুন Tuition Post-এর notification আর free hand raise", "Profile, ID যাচাই আর review মিলিয়ে Trust Score", "নিজের recorded course, প্রতি ভর্তিতে ৭০% আপনার", "MyNotes-এ নিজের নোট বিক্রি, প্রতি বিক্রিতে ৭০% পর্যন্ত", "চাইলে TSC Pro (প্রথম মাস free), Profile Boost আর Premium Portfolio"] },
        { h: "Verified হতে", p: "Profile সম্পূর্ণ করুন, NID বা University ID upload করুন। Admin সাধারণত ২৪–৪৮ ঘণ্টায় যাচাই করেন। Verified হলেই profile সবার কাছে দেখাবে।" },
      ],
    },
    en: {
      title: "For teachers | TSC",
      description: "0% commission, a free profile and verification, hand-raises on tuition posts, sell notes on MyNotes.",
      eyebrow: "Teachers",
      lead: "Bring your skills to the right students, with zero commission.",
      blocks: [
        { h: "What you get", list: ["A free profile, verification and a place in search", "Alerts for new tuition posts in your area and free hand-raises", "A Trust Score built from your profile, ID check and reviews", "Your own recorded course, 70% of every enrolment is yours", "Sell your notes on MyNotes, up to 70% of every sale", "Optional TSC Pro (first month free), Profile Boost and Premium Portfolio"] },
        { h: "Getting verified", p: "Complete your profile and upload your national or university ID. Admins usually check within 24–48 hours; once verified, your profile is visible to everyone." },
      ],
    },
  },
  about: {
    bn: {
      title: "আমাদের কথা | TSC",
      description: "TSC: Trust · Success · Care। বিশ্বাস থেকে সাফল্য, যত্নের মধ্য দিয়ে।",
      eyebrow: "Trust · Success · Care",
      lead: "TSC শুরু হয়েছিল একটা সহজ প্রশ্ন থেকে: ভালো teacher খোঁজা কি আরও সহজ হতে পারে? আমরা প্রতিটা teacher যাচাই করি, প্রতিটা ফি স্বচ্ছ রাখি, আর student-এর সাফল্যকেই আসল মাপকাঠি মানি।",
      blocks: [
        { h: "আমাদের নীতি", list: ["স্বচ্ছ মূল্য, কোনো লুকানো খরচ নেই", "Student-বান্ধব: খোঁজা আর post করা সবসময় free", "Teacher-দের জন্য ০% commission", "আপনার প্রতিটা কথা একজন মানুষ শোনেন"] },
        { h: "যোগাযোগ", p: "Email: tsc.mmh.bd@gmail.com · WhatsApp: নিচের সবুজ বাটন · চট্টগ্রাম, বাংলাদেশ" },
      ],
    },
    en: {
      title: "About | TSC",
      description: "TSC: Trust · Success · Care. Where trust leads to success through care.",
      eyebrow: "Trust · Success · Care",
      lead: "TSC began with a simple question: could finding a good teacher be easier? We verify every teacher, keep every fee transparent, and measure ourselves by students' success.",
      blocks: [
        { h: "Our principles", list: ["Clear prices, no hidden costs", "Student-friendly: searching and posting are always free", "0% commission for teachers", "A real person listens to everything you tell us"] },
        { h: "Contact", p: "Email: tsc.mmh.bd@gmail.com · WhatsApp: the green button below · Chattogram, Bangladesh" },
      ],
    },
  },
  "user-guide": {
    bn: {
      title: "User Guide ও FAQ | TSC",
      description: "TSC ব্যবহারের নিয়ম, payment, refund, verification আর MathSprint, সব প্রশ্নের উত্তর।",
      eyebrow: "সাহায্য",
      lead: "সবচেয়ে বেশি জিজ্ঞেস করা প্রশ্নগুলো। উত্তর না পেলে নিচের WhatsApp বাটনে চাপুন।",
      blocks: [
        {
          faq: [
            ["কীভাবে payment করব?", "Service বাছাই করলে bKash payment পাতা খুলবে। দেখানো নম্বরে ঠিক ওই টাকা Send Money করে sender নম্বর আর TrxID জমা দিন। Admin সাধারণত ১–৩ ঘণ্টায় যাচাই করেন।"],
            ["Unlock-এর টাকা কখন ফেরত পাব?", "Teacher Reject করলে বা ৭২ ঘণ্টায় উত্তর না দিলে পুরো টাকা ফেরত দেওয়া হয়। Accept হওয়ার পর ৭ দিনের মধ্যে নম্বর ভুল বা বন্ধ বলে জানালে TSC যাচাই করে পুরো টাকা ফেরত দেয়। নম্বর ঠিক থাকলে Accept-এর পর ফেরত নেই।"],
            ["Trial class কি free?", "হ্যাঁ। TSC trial-এর জন্য কোনো টাকা নেয় না। তবে trial book করতে আগে teacher-এর সাথে যোগাযোগ (Unlock বা Smart Match) থাকতে হবে।"],
            ["পুরনো Connects-এর কী হলো?", "Connects ছিল পুরনো TSC-র উপহার, টাকা দিয়ে কেনা কিছু নয়। নতুন TSC-তে এগুলোর আর দরকার নেই, তাই তুলে দেওয়া হয়েছে। Teacher খোঁজা, Tuition Post, Trial, Quiz Vault আর MathSprint এখন সবার জন্য free।"],
            ["Teacher হিসেবে verified হব কীভাবে?", "Profile পাতায় NID বা University ID-র ছবি upload করুন। Admin ২৪–৪৮ ঘণ্টায় যাচাই করবেন।"],
            ["Password ভুলে গেছি", "Log in পাতায় 'Password ভুলে গেছেন?' চাপুন, email-এ reset link যাবে।"],
            ["MathSprint-এ কীভাবে অংশ নেব?", "MathSprint পাতা থেকে free registration করুন। পরীক্ষার দিন সময়মতো একই device থেকে 'পরীক্ষা শুরু করুন' চাপুন।"],
          ],
        },
      ],
    },
    en: {
      title: "User guide & FAQ | TSC",
      description: "How to use TSC: payments, refunds, verification and MathSprint, answers to common questions.",
      eyebrow: "Help",
      lead: "The most common questions. Can't find an answer? Tap the WhatsApp button below.",
      blocks: [
        {
          faq: [
            ["How do I pay?", "Choose a service and the bKash payment page opens. Send exactly the amount shown to the number shown, then submit your sender number and TrxID. Admins usually verify within 1–3 hours."],
            ["When is an unlock refunded?", "If the teacher declines or doesn't reply within 72 hours, you get a full refund. If the number turns out to be wrong or switched off, report it within 7 days of acceptance; TSC checks it and refunds you in full. If the number works, the fee isn't refundable after acceptance."],
            ["Is the trial class free?", "Yes. TSC charges nothing for trials, but you need to be connected with the teacher first (unlock or Smart Match)."],
            ["What happened to my old Connects?", "Connects were a gift on the old TSC, never something you paid for. The new TSC does not need them, so they have been retired. Finding teachers, tuition posts, trials, Quiz Vault and MathSprint are now free for everyone."],
            ["How do I get verified as a teacher?", "Upload a photo of your national or university ID on your profile page. Admins check within 24–48 hours."],
            ["I forgot my password", "Tap 'Forgot password?' on the login page and we'll email you a reset link."],
            ["How do I join MathSprint?", "Register for free on the MathSprint page. On exam day, tap 'Start exam' on time from the same device."],
          ],
        },
      ],
    },
  },
  terms: {
    bn: {
      title: "Terms of Service | TSC",
      description: "TSC ব্যবহারের শর্তাবলি।",
      eyebrow: "নীতিমালা",
      lead: "TSC (tscmmh.bd) ব্যবহার করে আপনি নিচের শর্তগুলো মেনে নিচ্ছেন।",
      updated: "২০২৭-০১-০১",
      blocks: [
        { h: "১. Account", p: "সঠিক তথ্য দিয়ে account খুলবেন; একজনের একটাই account। ১৮ বছরের কম বয়সীদের ক্ষেত্রে অভিভাবকের সম্মতি প্রয়োজন।" },
        { h: "২. TSC-র ভূমিকা", p: "TSC student/অভিভাবক আর teacher-দের মধ্যে যোগাযোগের platform। পড়ানোর চুক্তি, বেতন আর সময়সূচি দুই পক্ষের নিজেদের বিষয়; TSC কোনো commission নেয় না।" },
        { h: "৩. যাচাই", p: "Teacher-দের পরিচয়পত্র যাচাই করা হয়, তবে তা পড়ানোর মানের নিশ্চয়তা নয়। Review আর trial দেখে সিদ্ধান্ত নিন।" },
        { h: "৪. আচরণ", list: ["TSC-র বাইরে যোগাযোগের তথ্য শেয়ার করে fee এড়ানো নিষেধ", "ভুয়া review, হয়রানি বা অসম্মানজনক আচরণ নিষেধ", "MyNotes-এর নোট share বা পুনর্বিক্রয় নিষেধ", "MathSprint-এ অসদুপায় অবলম্বনে ফলাফল বাতিল"] },
        { h: "৫. Payment", p: "সব ফি bKash-এ, admin যাচাইয়ের পর সেবা চালু হয়। ফেরতের নিয়ম Refund Policy-তে।" },
        { h: "৬. Account স্থগিত", p: "শর্ত ভাঙলে admin কারণ জানিয়ে account সাময়িক বা স্থায়ীভাবে স্থগিত করতে পারেন।" },
        { h: "৭. MyNotes-এ নোট দেওয়ার চুক্তি", list: [
          "নোট নিজের লেখা হতে হবে, অথবা বিক্রি করার লিখিত অনুমতি থাকতে হবে। বই, guide, coaching sheet বা অন্যের নোটের copy দেওয়া যাবে না।",
          "প্রতিটা নোট আগে TSC দেখে। দরকার হলে কী ঠিক করতে হবে লিখে ফেরত পাঠায়, ঠিক করে আবার পাঠানো যায়।",
          "দাম ঠিক হয় দুই পক্ষের সম্মতিতে। লেখক দাম চান, TSC অন্য দাম প্রস্তাব করতে পারে, লেখক রাজি হতে পারেন বা নিজের দাম জানাতে পারেন। দুই পক্ষ একই দামে রাজি না হলে নোট live হয় না।",
          "নোট যেমন আছে তেমন প্রকাশ হলে প্রতিটা বিক্রির ৭০% লেখকের, ৩০% TSC-র। TSC নোটটা পরিষ্কার digital PDF বানিয়ে দিলে ৬০% লেখকের, ৪০% TSC-র। কোনটা চান তা লেখক নিজে বেছে নেন, আর digital version দেখে রাজি হলে তবেই বিক্রি শুরু হয়।",
          "৳১,০০০ জমলে টাকা তোলার আবেদন করা যায়, সাধারণত ৩ কার্যদিবসে লেখকের bKash-এ পৌঁছায়। বিক্রি পুরো বন্ধ করে দিলে ৳১,০০০-র কম হলেও জমা টাকার পুরোটা তোলা যায়। কোনো বিক্রির টাকা ক্রেতাকে ফেরত দিতে হলে সেই বিক্রির ভাগও বাদ যায়।",
          "কত বিক্রি হবে তার নিশ্চয়তা TSC দেয় না।",
          "লেখার সত্যতা আর স্বত্বের দায় লেখকের। অন্যের স্বত্ব ভাঙার অভিযোগ এলে TSC নোট সরাতে পারে, আর বিষয়টা মীমাংসা না হওয়া পর্যন্ত ওই নোটের না তোলা টাকা আটকে রাখতে পারে।",
          "লেখক যখন খুশি নোট সরাতে পারেন। যাঁরা আগেই কিনেছেন, তাঁদের library-তে নোটটা থাকবে।",
          "Live নোট বদলালে নতুন version-ও আগে যাচাই হয়। ততক্ষণ আগেরটাই থাকে।",
        ] },
        { h: "৮. যোগাযোগ", p: "প্রশ্ন থাকলে tsc.mmh.bd@gmail.com বা WhatsApp-এ জানান।" },
      ],
    },
    en: {
      title: "Terms of Service | TSC",
      description: "Terms for using TSC.",
      eyebrow: "Policies",
      lead: "By using TSC (tscmmh.bd) you agree to the following terms.",
      updated: "2027-01-01",
      blocks: [
        { h: "1. Accounts", p: "Provide accurate information; one account per person. Users under 18 need a guardian's consent." },
        { h: "2. TSC's role", p: "TSC connects students/guardians with teachers. Teaching arrangements, fees and schedules are between the two parties; TSC takes no commission." },
        { h: "3. Verification", p: "Teachers' identity documents are checked, but this doesn't guarantee teaching quality. Use reviews and the free trial to decide." },
        { h: "4. Conduct", list: ["No sharing contact details to bypass fees", "No fake reviews, harassment or abusive behaviour", "No sharing or reselling MyNotes content", "Cheating in MathSprint voids results"] },
        { h: "5. Payments", p: "All fees are paid via bKash and services start after admin verification. Refunds follow the Refund Policy." },
        { h: "6. Suspension", p: "Admins may suspend accounts that break these terms, with a stated reason." },
        { h: "7. MyNotes writer agreement", list: [
          "The note must be your own work, or you must hold written permission to sell it. No copies of books, guides, coaching sheets or other people's notes.",
          "TSC checks every note first. When something needs fixing it comes back with the reason, and you can send it again.",
          "The price is agreed by both sides. You ask a price, TSC may offer another, and you can accept or name your own. A note goes live only when both sides agree on the same price.",
          "When your note is published as it is, you receive 70% of each sale and TSC 30%. When TSC turns it into a clean digital PDF, you receive 60% and TSC 40%. You choose which, and the digital version is sold only after you have seen it and agreed.",
          "You can request a payout from ৳1,000, usually sent to your bKash within 3 working days. If you stop selling altogether, you can take out all that is yours, even below ৳1,000. If a sale is refunded to the buyer, its share is taken back.",
          "TSC does not promise any number of sales.",
          "You are responsible for the content and the rights to it. After a rights complaint TSC may remove the note and hold its unpaid earnings until the matter is settled.",
          "You can withdraw a note at any time. People who already bought it keep it in their library.",
          "Edits to a live note are checked first; until then the earlier version stays on sale.",
        ] },
        { h: "8. Contact", p: "Questions? Email tsc.mmh.bd@gmail.com or message us on WhatsApp." },
      ],
    },
  },
  credits: {
    bn: {
      title: "কৃতজ্ঞতা আর সূত্র | TSC",
      description: "TSC MCQ-র প্রশ্নের কোন অংশ কোথা থেকে এসেছে।",
      eyebrow: "সূত্র",
      lead: "যাদের খোলা কাজ আমাদের সাহায্য করেছে, তাদের নাম এখানে।",
      updated: "২০২৭-০১-০১",
      blocks: [
        { h: "Medical, Dental আর AFMC ভর্তি পরীক্ষার প্রশ্ন", p: "প্রশ্ন আর option-গুলো BanglaMedQA dataset থেকে নেওয়া, তৈরি করেছেন Ajwad Abrar ও তাঁর সহকর্মীরা (huggingface.co/datasets/ajwad-abrar/BanglaMedQA)। License: CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0)। আমরা কিছু প্রশ্ন বাদ দিয়েছি, উত্তর আবার মিলিয়েছি, option-এর ক্রম বদলেছি আর ব্যাখ্যা ও MMH Trick নিজেরা লিখেছি। প্রশ্ন আর option ওই একই license-এ খোলা থাকছে, ব্যাখ্যা আর MMH Trick TSC-র নিজের লেখা।" },
        { h: "ভুল চোখে পড়লে", p: "tsc.mmh.bd@gmail.com-এ জানান, আমরা মিলিয়ে ঠিক করে দেব।" },
      ],
    },
    en: {
      title: "Credits and sources | TSC",
      description: "Where parts of the TSC MCQ questions come from.",
      eyebrow: "Sources",
      lead: "The open work that helped us, by name.",
      updated: "2027-01-01",
      blocks: [
        { h: "Medical, dental and AFMC admission questions", p: "The questions and options come from the BanglaMedQA dataset by Ajwad Abrar and colleagues (huggingface.co/datasets/ajwad-abrar/BanglaMedQA). License: CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0). We left some out, checked the answers again, reordered the options and wrote the solutions and MMH Tricks ourselves. The questions and options stay open under that same license; the solutions and MMH Tricks are TSC's own writing." },
        { h: "Seen a mistake?", p: "Email tsc.mmh.bd@gmail.com and we will check and correct it." },
      ],
    },
  },
  "privacy-policy": {
    bn: {
      title: "Privacy Policy | TSC",
      description: "TSC আপনার তথ্য কীভাবে সংগ্রহ, ব্যবহার আর সুরক্ষিত রাখে।",
      eyebrow: "নীতিমালা",
      lead: "আপনার তথ্য আপনার। আমরা শুধু সেবা দিতে যতটুকু দরকার ততটুকুই রাখি।",
      updated: "২০২৭-০১-০২",
      blocks: [
        { h: "যা সংগ্রহ করি", list: ["নাম, email, মোবাইল, এলাকা, পড়াশোনা/পড়ানোর তথ্য", "Teacher-দের পরিচয়পত্র (শুধু admin দেখেন, আলাদা সুরক্ষিত storage-এ)", "Payment-এর sender নম্বর আর TrxID", "Site ব্যবহারের সাধারণ পরিসংখ্যান"] },
        { h: "কীভাবে ব্যবহার করি", p: "Match, যাচাই, payment যাচাই, notification আর নিরাপত্তার জন্য। খারাপ আচরণ আর গোপন তথ্য ফাঁস ঠেকাতে TSCI নতুন post, মন্তব্য আর বার্তা দেখে সন্দেহজনকগুলো admin-কে জানায়। আপনার তথ্য কখনো বিক্রি করা হয় না।" },
        { h: "কারা দেখে", p: "আপনার মোবাইল নম্বর শুধু তখনই অন্য পক্ষ দেখে যখন Unlock accept হয় বা Smart Match হয়। Public profile-এ নম্বর, ঠিকানা বা পরিচয়পত্র থাকে না।" },
        { h: "আপনার অধিকার", p: "Profile পাতা থেকে তথ্য বদলাতে পারেন। Account মুছতে চাইলে admin-কে জানান।" },
      ],
    },
    en: {
      title: "Privacy Policy | TSC",
      description: "How TSC collects, uses and protects your information.",
      eyebrow: "Policies",
      lead: "Your data is yours. We keep only what we need to serve you.",
      updated: "2027-01-02",
      blocks: [
        { h: "What we collect", list: ["Name, email, mobile, area, study/teaching details", "Teachers' ID documents (admins only, in separate protected storage)", "Payment sender number and TrxID", "General site-usage statistics"] },
        { h: "How we use it", p: "For matching, verification, payment checks, notifications and safety. We never sell your data." },
        { h: "Who sees what", p: "Your mobile number is shown to the other side only after an unlock is accepted or a Smart Match is made. Public profiles never show numbers, addresses or ID documents." },
        { h: "Your rights", p: "Edit your details on your profile page. To delete your account, ask an admin." },
      ],
    },
  },
  "refund-policy": {
    bn: {
      title: "Refund Policy | TSC",
      description: "কোন সেবায় কখন টাকা ফেরত পাবেন।",
      eyebrow: "নীতিমালা",
      lead: "যে সেবা পাবেন, শুধু তারই দাম। দিতে না পারলে পুরো টাকা ফেরত।",
      updated: "২০২৭-০১-০২",
      blocks: [
        { h: "নম্বর Unlock", p: "Teacher Reject করলে বা ৭২ ঘণ্টার মধ্যে উত্তর না দিলে পুরো টাকা ফেরত। Accept হওয়ার পর ৭ দিনের মধ্যে নম্বর ভুল বা বন্ধ বলে জানালে TSC যাচাই করে পুরো টাকা ফেরত দেয়। নম্বর ঠিক থাকলে Accept-এর পর ফেরত নেই।" },
        { h: "Smart Match", p: "Payment-এর পর TSC কোনো teacher প্রস্তাব করতে না পারলে পুরো টাকা ফেরত। প্রস্তাবের পর ফেরতযোগ্য নয় (একবার free replacement আছে)।" },
        { h: "MathSprint", p: "পরীক্ষা free। ঐচ্ছিক বই Preparation Companion খুলে যাওয়ার পর ফেরতযোগ্য নয়, যদি না ফাইল নষ্ট বা ভুল হয়।" },
        { h: "জ্ঞান পিপাসা", p: "নোটের preview আর চূড়ান্ত দাম আগে দেখানো হয়, তার আগে কোনো টাকা নেওয়া হয় না। কেনার পর ফাইল না খুললে বা নোটে ভুল থাকলে বিনা খরচে ঠিক করে দিই, ঠিক করতে না পারলে পুরো টাকা ফেরত।" },
        { h: "Recorded course, MyNotes, Boost, Portfolio", p: "Digital পণ্য বা চালু হওয়া সেবা ফেরতযোগ্য নয়, যদি না ফাইল নষ্ট বা ভুল হয়। তখন ঠিক করে দেওয়া বা ফেরত।" },
        { h: "TSC MCQ Premium আর TSC Pro", p: "চালু হওয়ার পর মন বদলালে ফেরতযোগ্য নয়। তবে TSC নিজে সেবাটা বন্ধ করে দিলে বাকি দিনগুলোর টাকা হিসাব করে ফেরত দেয়। নিজে থেকে কখনো নবায়ন হয় না।" },
        { h: "কীভাবে ফেরত পাবেন", p: "যে bKash নম্বর থেকে পাঠিয়েছিলেন সেখানেই ফেরত পাঠানো হয়, সাধারণত ৩ কার্যদিবসের মধ্যে।" },
      ],
    },
    en: {
      title: "Refund Policy | TSC",
      description: "When you get your money back for each service.",
      eyebrow: "Policies",
      lead: "You pay only for a service you receive. If we cannot deliver it, you get a full refund.",
      updated: "2027-01-02",
      blocks: [
        { h: "Number unlock", p: "Full refund if the teacher declines or doesn't reply within 72 hours. If the number turns out to be wrong or switched off, report it within 7 days of acceptance: TSC checks it and refunds you in full. If the number works, it isn't refundable once accepted." },
        { h: "Smart Match", p: "Full refund if TSC can't propose any teacher after payment. Not refundable once a teacher is proposed (one free replacement included)." },
        { h: "MathSprint", p: "The exam is free. The optional Preparation Companion isn't refundable once it has opened for you, unless the file is broken or wrong." },
        { h: "Knowledge Thirst", p: "You see a preview and the final price before paying anything. If the file does not open or the note has a mistake we correct it free, and refund you in full if we cannot." },
        { h: "Recorded courses, MyNotes, Boost, Portfolio", p: "Digital goods and started services aren't refundable unless the file is broken or wrong, then we fix it or refund you." },
        { h: "TSC MCQ Premium and TSC Pro", p: "Not refundable for a change of mind once started. If TSC itself stops the service, the days that are left are refunded. It never renews by itself." },
        { h: "How refunds are paid", p: "To the same bKash number you paid from, usually within 3 working days." },
      ],
    },
  },
};

export const INFO_SLUGS = Object.keys(PAGES);
