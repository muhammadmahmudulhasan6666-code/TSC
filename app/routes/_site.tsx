import { Outlet, useLocation } from "react-router";
import { useLocale } from "~/i18n";
import { isAdminRole, useAuth } from "~/lib/auth";
import { usePublicSettings } from "~/lib/settings";
import { Backdrop } from "~/components/fx/ambient";
import { SiteFooter } from "~/components/site/footer";
import { SiteHeader } from "~/components/site/header";
import { TabBar } from "~/components/site/tab-bar";
import { Tsci } from "~/components/site/tsci";
import { WhatsAppFab } from "~/components/site/whatsapp-fab";

/** Shown instead of the page while an admin has paused the site. Log in stays open, so an admin can always get back. */
function Paused({ children }: { children: React.ReactNode }) {
  const { maintenance_mode: m } = usePublicSettings();
  const { me, ready } = useAuth();
  const { locale } = useLocale();
  const { pathname } = useLocation();
  if (!m?.on || !ready || isAdminRole(me) || /\/(login|forgot-password|reset-password)\/?$/.test(pathname)) return children;
  return (
    <div className="container-page grid min-h-[70svh] place-content-center gap-3 text-center">
      <h1 className="text-3xl sm:text-4xl">{locale === "bn" ? "TSC একটু পরেই ফিরছে" : "TSC will be right back"}</h1>
      <p className="mx-auto max-w-md whitespace-pre-line text-lg text-muted">{m.message || (locale === "bn" ? "আমরা site-টা আরও ভালো করছি। দরকার হলে WhatsApp-এ লিখুন।" : "We are improving the site. If you need anything, message us on WhatsApp.")}</p>
    </div>
  );
}

export default function SiteLayout() {
  const playing = /\/(league|boostedly-mcq)\/play\//.test(useLocation().pathname); // a timed run: nothing may cover the answers
  return (
    <>
      <Backdrop />
      <SiteHeader />
      <main id="main">
        <Paused>
          <Outlet />
        </Paused>
      </main>
      <SiteFooter />
      {!playing && (
        <>
          <Tsci />
          <WhatsAppFab />
          <TabBar />
        </>
      )}
    </>
  );
}
