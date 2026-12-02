"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/state/cart";
import { useData } from "@/lib/state/data";
import { Logo } from "./Logo";
import { IconBag, IconClose, IconMenu } from "./ui";

const NAV = [
  { href: "/tienda", label: "Tienda" },
  { href: "/tienda?cat=sets", label: "Sets" },
  { href: "/tienda?cat=leggings", label: "Leggings" },
  { href: "/tienda?cat=tops", label: "Tops" },
  { href: "/tienda?cat=enterizos", label: "Enterizos" },
  { href: "/nosotras", label: "Nosotras" },
];

/** Encabezado oscuro de la marca. En el inicio flota transparente sobre la portada. */
export function SiteHeader() {
  const { count, setOpen } = useCart();
  const { settings } = useData();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const overlay = path === "/";

  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const transparent = overlay && !scrolled;
  const promoText = settings.promoBanner.text.split(/\s*[·•|;\n]\s*/).filter((part) => !/(?:env[ií]os?\s+(?:gratis|gratuitos?|sin costo)|(?:gratis|gratuitos?)\s+(?:el\s+)?env[ií]o|free shipping)/i.test(part)).join(" · ").trim();

  return (
    <>
      {settings.promoBanner.enabled && promoText && (
        <div className="bg-[#1c0009] px-4 py-2 text-center text-[0.66rem] font-medium uppercase tracking-[0.22em] text-oro-claro">
          {promoText}
        </div>
      )}
      <header
        className={`sticky top-0 z-40 text-white transition-all duration-300 ${overlay ? "-mb-[76px]" : ""} ${
          transparent ? "bg-gradient-to-b from-black/40 to-transparent" : "bg-[#39000f]/95 shadow-[0_1px_0_rgba(255,255,255,.08)] backdrop-blur-md"
        }`}
      >
        <div className="mx-auto grid h-[76px] max-w-[1500px] grid-cols-[1fr_auto_1fr] items-center px-5 md:px-12">
          <div className="flex items-center">
            <button className="-ml-2 p-2 md:hidden" onClick={() => setMenu(true)} aria-label="Abrir menú">
              <IconMenu />
            </button>
            <nav className="hidden items-center gap-8 md:flex" aria-label="Principal">
              {NAV.slice(0, 4).map((n) => (
                <Link key={n.href} href={n.href} className="text-[0.68rem] font-medium uppercase tracking-[0.3em] text-white/85 transition-colors hover:text-oro-claro">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <Logo variant="white" height={42} priority />
          <div className="flex items-center justify-end gap-7">
            <nav className="hidden items-center gap-8 md:flex">
              <Link href="/tienda?cat=enterizos" className="text-[0.68rem] font-medium uppercase tracking-[0.3em] text-white/85 hover:text-oro-claro">Enterizos</Link>
              <Link href="/nosotras" className="text-[0.68rem] font-medium uppercase tracking-[0.3em] text-white/85 hover:text-oro-claro">Nosotras</Link>
            </nav>
            <button onClick={() => setOpen(true)} className="relative -mr-2 p-2" aria-label={`Abrir carrito, ${count} productos`}>
              <IconBag width={26} height={26} />
              {count > 0 && (
                <span className="bg-metal absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[0.65rem] font-bold text-bordo">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="fade absolute inset-0 bg-tinta/60" onClick={() => setMenu(false)} />
          <div className="slide-in-left pattern-petals absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-[#39000f] p-6 text-white">
            <div className="flex items-center justify-between">
              <Logo variant="white" height={34} href={null} />
              <button onClick={() => setMenu(false)} aria-label="Cerrar menú" className="p-2">
                <IconClose />
              </button>
            </div>
            <nav className="mt-10 flex flex-col">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="font-display border-b border-white/10 py-4 text-[1.8rem] text-oro-claro">
                  {n.label}
                </Link>
              ))}
            </nav>
            <p className="mt-auto text-xs uppercase tracking-[0.2em] text-white/60">Made to Empower. Move with Elegance.</p>
          </div>
        </div>
      )}
    </>
  );
}
