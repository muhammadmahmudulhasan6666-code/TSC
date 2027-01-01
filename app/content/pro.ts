// TSC Pro for teachers: every line must be true of workers/core/pro.ts.
const bn = {
  title: "TSC Pro", tag: "Verified teacher-দের জন্য", lead: "আপনার এলাকায় নতুন student এলে সবার আগে জানুন, আর দেখুন কারা আপনাকে খুঁজছে।",
  gifts: [
    ["নতুন Tuition Post-এর খবর আগে", "আপনার subject আর এলাকার post খুললেই সাথে সাথে খবর পাবেন। বাকিরা খবর পান ১ ঘণ্টা পরে।"],
    ["প্রতি ৩০ দিনে একটা ৭ দিনের Boost", "আলাদা কিনলে ৳৭০। যেদিন খুশি এক চাপে চালু করুন।"],
    ["Profile-এর পুরো হিসাব", "কোন দিন কতজন দেখলেন, কোন সময়ে বেশি, কোন জেলা থেকে।"],
    ["Pro badge", "Card আর profile-এ থাকবে। মানে আপনি Pro নিয়েছেন, এটা যোগ্যতার সনদ নয়।"],
  ] as [string, string][],
  honest: "Pro নিলে Trust Score, Verified badge বা search-এর সাধারণ ক্রম বদলায় না, tuition-এর নিশ্চয়তাও দেয় না। Verification সবসময় free।",
  start: "৩০ দিন free চালু করুন", startNote: "কোনো টাকা বা payment-এর তথ্য লাগবে না। শেষ হলে নিজে থেকে কিছু কাটবে না।", buy: (m: string, p: string) => `${m} নিন, ${p}`, more: (m: string, p: string) => `আরও ${m} যোগ করুন, ${p}`, buyNote: "নিজে থেকে নবায়ন হয় না। আগে নিলে দিনগুলো যোগ হয়।",
  on: "Pro চালু আছে", until: "পর্যন্ত", waiting: "Payment যাচাই হচ্ছে", boostUse: "এবারের Boost চালু করুন", boostUsed: "এবারের Boost ব্যবহার হয়েছে", boostOn: "Boost চলছে", started: "TSC Pro চালু হয়েছে", boosted: "৭ দিনের Boost চালু হয়েছে",
  notYet: "Verified হওয়ার পর TSC Pro নিতে পারবেন। Verification free।", verify: "Verification দেখুন", views: "৩০ দিনে profile দেখা হয়েছে", times: "বার", before: "আগের ৩০ দিনে", people: "জন login করা মানুষ দেখেছেন", perDay: "প্রতিদিন কতবার", hours: "বেশি দেখা হয়", areas: "কোন জেলা থেকে", none: "এখনো দেখার হিসাব জমেনি। Profile-এর link share করলে বাড়বে।", locked: "দিন, সময় আর জেলার হিসাব Pro-তে খোলে।",
};
type T = typeof bn;
const en: T = {
  title: "TSC Pro", tag: "For verified teachers", lead: "Be the first to hear when a student near you needs a teacher, and see who is looking at you.",
  gifts: [
    ["Tuition posts, first", "You hear at once when a post opens in your subject and area. Others are told an hour later."],
    ["A 7-day Boost every 30 days", "Worth ৳70 on its own. Start it with one tap, any day you like."],
    ["Your profile in numbers", "How many looked each day, at what hours and from which districts."],
    ["Pro badge", "On your card and profile. It says that you take Pro; it is not a mark of quality."],
  ],
  honest: "Pro does not change your Trust Score, Verified badge or normal place in search, and it does not promise a tuition. Verification is always free.",
  start: "Start 30 free days", startNote: "No money or payment details needed. Nothing is charged when it ends.", buy: (m, p) => `Get ${m}, ${p}`, more: (m, p) => `Add ${m}, ${p}`, buyNote: "It never renews by itself. Buying early adds the days.",
  on: "Pro is on", until: "until", waiting: "Payment being checked", boostUse: "Start this month's Boost", boostUsed: "This month's Boost is used", boostOn: "Boost is running", started: "TSC Pro is on", boosted: "Your 7-day Boost has started",
  notYet: "You can take TSC Pro once you are verified. Verification is free.", verify: "See verification", views: "Profile views in 30 days", times: "views", before: "30 days before", people: "signed-in people looked", perDay: "Views each day", hours: "Busiest hours", areas: "From which districts", none: "No views to show yet. Sharing your profile link helps.", locked: "Days, hours and districts open with Pro.",
};
export const proText = (l: "bn" | "en") => (l === "bn" ? bn : en);
