import type { Route } from "./+types/get-app";
import { Bell, Smartphone, WifiOff } from "lucide-react";
import { useLocale } from "~/i18n";
import { AppSetup } from "~/components/site/app-setup";

export function meta({ location }: Route.MetaArgs) {
  const en = location.pathname.startsWith("/en");
  return [
    { title: en ? "Get the TSC app" : "TSC App install করুন" },
    { name: "description", content: en ? "Install TSC on your phone in one tap and get important news at once." : "এক চাপে TSC phone-এ install করুন, জরুরি খবর সাথে সাথে পান।" },
  ];
}

export default function GetApp() {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const why: [typeof Bell, string][] = [
    [Smartphone, bn ? "Home Screen-এর TSC icon থেকে সরাসরি খুলবে" : "Opens straight from the TSC icon"],
    [Bell, bn ? "Teacher, Trial আর payment-এর খবর সাথে সাথে" : "News on teachers, trials and payments at once"],
    [WifiOff, bn ? "আগে দেখা পাতা internet ছাড়াও খোলে, জায়গাও লাগে খুব কম" : "Pages you have seen open offline, and it takes very little space"],
  ];
  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-6 pb-28 pt-10 sm:pt-16">
      <div className="text-center">
        <img src="/brand/icon-512.png" alt="TSC" width={112} height={112} className="mx-auto size-28 rounded-[28px] shadow-[var(--glow-primary)]" />
        <h1 className="mt-6 text-3xl sm:text-5xl">{bn ? "TSC App" : "The TSC app"}</h1>
        <p className="mx-auto mt-3 max-w-md text-lg text-muted">{bn ? "Trust, Success, Care এখন আপনার হাতের মুঠোয়।" : "Trust, Success and Care in your pocket."}</p>
      </div>
      <AppSetup always />
      <ul className="grid gap-3">
        {why.map(([Icon, text]) => (
          <li key={text} className="flex items-center gap-3 rounded-2xl bg-surface/70 p-4">
            <Icon className="size-6 shrink-0 text-primary" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
