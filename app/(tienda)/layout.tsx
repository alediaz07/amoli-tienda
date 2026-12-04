import { CartDrawer } from "@/components/CartDrawer";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFab } from "@/components/WhatsAppFab";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="w-full min-w-0 max-w-full overflow-x-clip">{children}</main>
      <SiteFooter />
      <CartDrawer />
      <WhatsAppFab />
    </>
  );
}
