# Cowork-এর কাজ: TSC MCQ-র জন্য বই আর প্রশ্নপত্র জোগাড়

তুমি TSC (tscmmh.bd)-এর জন্য পড়ার উপকরণ জোগাড় করবে। পরে Claude Code এগুলো পড়ে নিজের ভাষায় নতুন MCQ লিখবে। তোমার কাজ শুধু খোঁজা, নামানো, নাম ঠিক করা আর তালিকা রাখা।

## কোথায় রাখবে
সব যাবে `C:\TSC Local\books`-এ। `C:\TSC Local\TSC` folder-এ কিছু রাখবে না, ওটা website-এর code।

```
books\
  1-school\          class-6 ... class-8\  bangla | english-version
  2-ssc\             bangla | english-version  \  common | science | commerce | arts
  3-hsc\             bangla | english-version  \  common | science | commerce | arts
  4-english-medium\  o-level | a-level  \  subject
  5-admission\       university | engineering | medical | cluster  \  প্রতিষ্ঠান
  6-bcs\             preliminary | written | syllabus
  7-job\             bank | primary | ntrca | other
  index.csv
  not-found.md
```

ফাইলের নাম: `subject_paper_version_year.pdf`, ছোট হাতের ইংরেজি। যেমন `physics_1st_bangla_2026.pdf`, `ju_a-unit_question_2023.pdf`।

## কোথা থেকে আনবে (এই ক্রমে)
1. **NCTB**: nctb.gov.bd, উপরের "পাঠ্যপুস্তক" menu। Class ৬ থেকে ১০-এর সব বই, আর একাদশ-দ্বাদশের যেগুলো NCTB নিজে দেয়। বাংলা আর English version দুটোই, সবচেয়ে নতুন বছরেরটা।
2. **PSC**: bpsc.gov.bd। BCS syllabus আর যত বছরের প্রশ্ন তারা নিজে দেয়।
3. **শিক্ষা বোর্ড আর বিশ্ববিদ্যালয়ের নিজের site**: SSC, HSC আর ভর্তি পরীক্ষার বিগত বছরের প্রশ্ন, syllabus, মানবণ্টন।
4. **বাংলাদেশ উন্মুক্ত বিশ্ববিদ্যালয়** (bou.ac.bd): SSC আর HSC-র খোলা পাঠ্যবই।
5. **English medium**: Cambridge আর Edexcel-এর নিজের site-এর syllabus, আর যেসব past paper তারা সবার জন্য খোলা রেখেছে।
6. **খোলা licence-এর বই**: OpenStax, LibreTexts, Wikibooks। Licence-এর নাম index-এ লিখবে।

Mahmud "student.bd" নামে একটা site-এর কথা মনে করতে পারছেন, ঠিকানাটা খোলেনি। কাছাকাছি নামের site পেলে আগে Mahmud-কে link দেখাবে, তারপর নামাবে।

## যা নামাবে না
- বাজারের guide বা লেখকের বইয়ের scan (যেমন কোনো প্রকাশনীর HSC বই, ভর্তি গাইড, BCS গাইড), যদি প্রকাশক নিজে free না দেয়। এমন বই দরকার মনে হলে নাম আর প্রকাশকের নাম `not-found.md`-তে লিখবে, Mahmud ঠিক করবেন কিনবেন কি না।
- Login, টাকা, app install বা CAPTCHA লাগে এমন কিছু।
- .exe, .apk, .zip বা PDF ছাড়া অন্য কিছু। "Download" নামের বিজ্ঞাপনে চাপ দেবে না।

## প্রতিটা ফাইলের জন্য
1. নামানোর পর খুলে দেখবে: ঠিক বই কি না, সব পাতা আছে কি না, লেখা পড়া যায় কি না।
2. `index.csv`-তে এক লাইন: `path, title, class_or_exam, group, subject, language, year, pages, source_url, publisher, licence, text_or_scan, downloaded_on`
   `text_or_scan`: লেখা select করা গেলে `text`, ছবি হলে `scan`।
3. একই বই দুবার রাখবে না। নতুন সংস্করণ পেলে পুরনোটা রেখে নতুনটার পাশে বছর লিখবে, কিছু মুছবে না।

## কোনটা আগে
প্রথম দিন: HSC আর SSC-র Science। তারপর Commerce, তারপর Arts। এরপর ভর্তি পরীক্ষার বিগত প্রশ্ন, তারপর BCS আর job, শেষে English medium।

প্রতিটা ভাগ শেষে Mahmud-কে ৩ লাইনে জানাবে: কয়টা পেলে, কোনটা পাওনি, পরে কোনটা ধরছ। আটকে গেলে থেমে থেকো না, `not-found.md`-তে লিখে পরেরটায় যাও।
