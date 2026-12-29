import { Outlet } from "react-router";
import { Backdrop } from "~/components/fx/ambient";
import { SiteFooter } from "~/components/site/footer";
import { SiteHeader } from "~/components/site/header";
import { TabBar } from "~/components/site/tab-bar";
import { WhatsAppFab } from "~/components/site/whatsapp-fab";

export default function SiteLayout() {
  return (
    <>
      <Backdrop />
      <SiteHeader />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter />
      <WhatsAppFab />
      <TabBar />
    </>
  );
}
