import { CartDrawer } from "@/components/CartDrawer";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { isCatalogPreview } from "@/lib/data/preview-mode";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {isCatalogPreview && <div className="bg-arena p-2 text-center text-xs text-bordo">DESARROLLO · Copia local de catálogo · No realizar pagos ni pedidos reales.</div>}
      <SiteHeader />
      <main className="w-full min-w-0 max-w-full overflow-x-clip">{children}</main>
      <SiteFooter />
      <CartDrawer />
      <WhatsAppFab />
    </>
  );
}
