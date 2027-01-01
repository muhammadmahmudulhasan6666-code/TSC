// Words of the security card in the profile and of the second login step.
const BN = {
  title: "নিরাপত্তা", old: "এখনকার password", fresh: "নতুন password", wrongOld: "এখনকার password মিলছে না। আরেকবার দেখুন।",
  devices: "যেখানে login করা আছে", here: "এই device", since: "login:", unknown: "পুরনো login", out: "Logout", outAll: "বাকি সব device থেকে logout", outDone: "Logout হয়ে গেছে", only: "শুধু এই device-এ login আছে।",
  step: "দুই ধাপের login", stepBody: "Password দেওয়ার পর email-এ ৬ সংখ্যার একটা code যাবে, সেটা দিলে তবেই ঢোকা যাবে। কেউ আপনার password জেনে ফেললেও admin panel-এ ঢুকতে পারবে না।",
  on: "চালু আছে", turnOn: "চালু করুন", turnOff: "বন্ধ করুন", sent: "আপনার email-এ ৬ সংখ্যার code পাঠিয়েছি। Spam folder-ও দেখুন।", code: "৬ সংখ্যার code", confirm: "নিশ্চিত করুন", cancel: "থাক", nowOn: "দুই ধাপের login চালু হয়েছে", nowOff: "দুই ধাপের login বন্ধ হয়েছে",
  codeTitle: "Email-এ যাওয়া code দিন", enter: "ঢুকুন", back: "আবার শুরু থেকে",
  wrong_code: "Code মিলছে না। ভালো করে দেখে আবার দিন।", code_expired: "এই code আর চলবে না। আবার নতুন code নিন।", code_not_sent: "Email পাঠানো গেল না। একটু পরে আবার চেষ্টা করুন।", rate_limited: "অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পর আবার দিন।", other: "এখন হলো না। একটু পরে আবার চেষ্টা করুন।",
};
const EN: typeof BN = {
  title: "Security", old: "Current password", fresh: "New password", wrongOld: "That is not your current password. Please check it.",
  devices: "Where you are signed in", here: "This device", since: "signed in", unknown: "Earlier login", out: "Sign out", outAll: "Sign out every other device", outDone: "Signed out", only: "You are signed in only on this device.",
  step: "Two-step login", stepBody: "After the password we mail you a six-digit code, and only that code opens the account. Even someone who knows your password cannot reach the admin panel.",
  on: "On", turnOn: "Turn on", turnOff: "Turn off", sent: "We mailed you a six-digit code. Look in the spam folder too.", code: "Six-digit code", confirm: "Confirm", cancel: "Cancel", nowOn: "Two-step login is on", nowOff: "Two-step login is off",
  codeTitle: "Enter the code from your e-mail", enter: "Log in", back: "Start again",
  wrong_code: "That code does not match. Please check it.", code_expired: "This code no longer works. Please get a new one.", code_not_sent: "The mail could not be sent. Please try again in a moment.", rate_limited: "Too many tries. Please wait 15 minutes.", other: "That did not work. Please try again in a moment.",
};
export const securityText = (locale: string) => (locale === "bn" ? BN : EN);
export const codeError = (locale: string, code: string) => {
  const x = securityText(locale);
  return code in x && /_/.test(code) ? x[code as "wrong_code"] : x.other;
};
