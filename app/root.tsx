import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import type { Route } from "./+types/root";
import { getDict, localeFromPath, localizePath, stripLocale } from "~/i18n";
import { themeInitScript } from "~/components/site/theme";
import { ErrorState } from "~/components/site/error-state";
import { useEffect } from "react";
import { Toaster, toast } from "sonner";
import { ShareSheet } from "~/components/site/social";
import { AuthProvider } from "~/lib/auth";
import "./app.css";

export const SITE_URL = import.meta.env.VITE_SITE_URL ?? "https://tscmmh.bd";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: "/fonts/Kalpurush.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "preload", href: "/fonts/Tinos-latin-400-normal.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon-64.png", type: "image/png", sizes: "64x64" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.webmanifest" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const locale = localeFromPath(pathname);
  const bare = stripLocale(pathname);
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#fbf8f6" />
        <meta name="google-site-verification" content="i-PdyHjFWYgEQ_ZOYOvertS-sWzZo9hB3B76R3wcBQg" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="alternate" hrefLang="bn" href={SITE_URL + localizePath(bare, "bn")} />
        <link rel="alternate" hrefLang="en" href={SITE_URL + localizePath(bare, "en")} />
        <link rel="alternate" hrefLang="x-default" href={SITE_URL + localizePath(bare, "bn")} />
        <Meta />
        <Links />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
        {/* Installable app + offline fallback (production builds only). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.tscInstall=e;dispatchEvent(new Event('tsc-install'))});addEventListener('appinstalled',()=>{window.tscInstall=null;dispatchEvent(new Event('tsc-install'))});if('serviceWorker' in navigator && !/localhost|127\\.0\\.0\\.1/.test(location.hostname)){addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}`,
          }}
        />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(() => {
    const say = () => toast.info(localeFromPath(location.pathname) === "bn" ? `আজ server-এর দৈনিক সীমা শেষ, তাই Log in সাময়িক বন্ধ। ${new Date().getUTCHours() >= 18 ? "আজ" : "আগামীকাল"} সকাল ৬টার পর আবার সব চলবে, আপনার কোনো তথ্য হারায়নি।` : `The server has reached its limit for today, so logging in is paused. Everything works again after 6 am ${new Date().getUTCHours() >= 18 ? "today" : "tomorrow"} (Bangladesh time), and nothing you saved is lost.`, { id: "rest", duration: Infinity });
    addEventListener("tsc-rest", say);
    return () => removeEventListener("tsc-rest", say);
  }, []);
  return (
    <AuthProvider>
      <Outlet />
      <ShareSheet />
      <Toaster position="top-center" richColors closeButton toastOptions={{ className: "font-serif" }} />
    </AuthProvider>
  );
}

export function HydrateFallback() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-busy="true">
      <img src="/apple-touch-icon.png" alt="TSC" width={72} height={72} className="size-18 animate-pulse rounded-2xl motion-reduce:animate-none" />
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = getDict(typeof window === "undefined" ? "bn" : localeFromPath(window.location.pathname));
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (import.meta.env.DEV && error instanceof Error) console.error(error);
  return (
    <ErrorState
      code={notFound ? "404" : undefined}
      title={notFound ? t.errors.notFoundTitle : t.errors.genericTitle}
      body={notFound ? t.errors.notFoundBody : t.errors.genericBody}
      action={t.errors.backHome}
    />
  );
}
