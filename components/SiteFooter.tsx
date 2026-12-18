"use client";

import Link from "next/link";
import { useData } from "@/lib/state/data";
import { whatsappUrl } from "@/lib/whatsapp";
import { Logo } from "./Logo";
import { IconInstagram, IconWhatsApp, IconChevron } from "./ui";

export function SiteFooter() {
  const { settings } = useData();
  return (
    <footer className="mt-24 bg-bordo text-white">
      <div className="hairline-metal" />
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo variant="white" height={56} href={null} />
          <p className="font-display mt-6 max-w-xs text-2xl leading-snug text-oro-claro">
            Made to Empower. Move with Elegance.
          </p>
          <div className="mt-6 flex gap-3">
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition hover:bg-white hover:text-bordo">
              <IconInstagram />
            </a>
            <a href={whatsappUrl(settings.whatsappNumber, "Hola AMOLÍ 💛, tengo una consulta.")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition hover:bg-white hover:text-bordo">
              <IconWhatsApp />
            </a>
          </div>
        </div>
        <FooterCol title="Tienda" links={[["Todo", "/tienda"], ["Sets", "/tienda?cat=sets"], ["Leggings", "/tienda?cat=leggings"], ["Tops y Camisas", "/tienda?cat=tops"], ["Enterizos", "/tienda?cat=enterizos"], ["Shorts", "/tienda?cat=shorts"]]} />
        <FooterCol title="Ayuda" links={[["Guía de tallas", "/guia-de-tallas"], ["Envíos y cambios", "/envios-y-cambios"], ["Cómo comprar", "/envios-y-cambios#como-comprar"]]} />
        <FooterCol title="AMOLÍ" links={[["Nosotras", "/nosotras"], ["Privacidad", "/privacidad"]]} extra={<p className="mt-3 text-sm text-white/65">{settings.email}</p>} />
      </div>
      <div className="border-t border-white/10 px-6 py-6 text-center text-[0.7rem] uppercase tracking-[0.2em] text-white/50">
        © {new Date().getFullYear()} AMOLÍ Sportwear · Hecho en Costa Rica 🇨🇷
      </div>
    </footer>
  );
}

function FooterCol({ title, links, extra }: { title: string; links: [string, string][]; extra?: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow !text-oro">{title}</p>
      <ul className="mt-5 space-y-3">
        {links.map(([l, h]) => (
          <li key={l}>
            <Link href={h} className="group inline-flex items-center gap-1 text-sm text-white/80 transition hover:text-white">
              {l}
              <IconChevron width={14} height={14} className="opacity-0 transition group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
      {extra}
    </div>
  );
}
