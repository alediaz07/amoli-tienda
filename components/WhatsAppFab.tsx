"use client";

import { usePathname } from "next/navigation";
import { useData } from "@/lib/state/data";
import { whatsappUrl } from "@/lib/whatsapp";
import { IconWhatsApp } from "./ui";

export function WhatsAppFab() {
  const { settings } = useData();
  const path = usePathname();
  const onProduct = path.startsWith("/producto");
  if (path === "/carrito") return null;
  return (
    <a
      href={whatsappUrl(settings.whatsappNumber, "Hola AMOLÍ 💛, me gustaría más información.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className={`no-print fixed ${onProduct ? "max-md:hidden" : ""} bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-[0_10px_30px_-8px_rgba(31,157,85,.7)] transition hover:scale-105 md:bottom-7 md:right-7`}
    >
      <IconWhatsApp width={28} height={28} />
    </a>
  );
}
