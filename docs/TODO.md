# TSC: কাজের তালিকা (২০২৭-০১-০১)

## স্থায়ী নিয়ম (Mahmud)
- যাচাই ছাড়া কোনো প্রশ্ন বা উত্তর site-এ যাবে না। হিসাব মেলায় `scripts/questions/check.py` (SymPy); ভুল পেলে `own-questions.mjs` পাঠাতেই দেয় না। তথ্যের প্রশ্ন আলাদা করে পড়ে মেলাতে হয়, engine সেটা পারে না।
- প্রতিটা পরীক্ষার শেষে: result card, সব জায়গায় share, ভুলগুলোর সঠিক উত্তর।
- লেখা হবে বন্ধুর মতো, ভদ্র, বইয়ের ভাষায় না, কিন্তু পেশাদার।

## শেষ
- [x] Result card, share, "ভুলগুলো শিখে নাও": TSC MCQ, Quiz Vault, MathSprint
- [x] Log out: teacher, student, admin; phone ও desktop
- [x] Desktop notification: push server ধীর হলে ৯০ সেকেন্ড পর্যন্ত অপেক্ষা
- [x] TSCI-র কালো logo, 4K
- [x] TSC Pro (৩০ দিন free, পরে ৩০ দিন ৳২০০, নিজে থেকে কাটে না)
- [x] Smart Match: admin এক চাপে teacher পাঠান
- [x] Access test: admin-এর কোনো কাজ অন্য role চালাতে পারে না (`workers/core/test/rights.test.ts`)

## next branch-এ তৈরি, live হয়নি (server ২ জানুয়ারি সকাল ৬টার পর)
- [x] Admin-এর দুই ধাপের login, device-এর তালিকা, নতুন device-এর খবর, password বদলাতে পুরনো password (`workers/core/access.ts`)
- [x] দিনের database সীমার পাহারা, বড় গোনা মনে রাখা (`Db.keep`, `scripts/test/reads.mjs`)
- [x] চার role-এর local test: `scripts/test/walk.mjs`
- [x] Free feature-এ login, login ছাড়া blur (`app/components/site/veil.tsx`)
- [x] প্রশ্নের আলাদা section: MMH, বিগত বছর, topic; board paper loader (`scripts/core/ocean.mjs`)
- [x] জ্ঞান পিপাসা আর ভেতরে পড়ার reader (`workers/core/reader.ts`)
- [x] পুরো পথের test: `scripts/test/journeys*.mjs` (phone আর computer)

পুরো পরিকল্পনা: `docs/plan/master-plan.html`

## বাকি
- [ ] Live: backup, core, build, push; প্রশ্ন ভাগ করে তোলা (`ocean.mjs main <from> <count>`, পরে ops `exams`)
- [ ] বাকি board paper ও university-র বিগত প্রশ্ন
- [ ] সব পাতার লেখা আবার পড়ে সহজ ও আন্তরিক করা
- [ ] Live course. চালুর আগে: আলেমের মত (টাকা ধরে রাখা, ৩০% ফি, সংখ্যা না হলে বাতিল) আর merchant account
- [ ] PhysicsSprint, ChemSprint, BioSprint: প্রশ্নপত্র (তারিখ ঠিক আছে)
- [ ] বই থেকে নতুন প্রশ্ন, আগে যাচাই
- [ ] MCQ bank-এর যে প্রশ্নের হিসাব ব্যাখ্যায় লেখা নেই, সেগুলোর যাচাই
