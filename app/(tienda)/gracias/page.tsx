"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { IconCheck, IconWhatsApp } from "@/components/ui";
import { colones } from "@/lib/format";
import { useData } from "@/lib/state/data";
import type { Order } from "@/lib/types";
import { buildOrderMessage, PAYMENT_LABEL, whatsappUrl } from "@/lib/whatsapp";
import { isCatalogPreview } from "@/lib/data/preview-mode";

function Thanks() {
  const code = useSearchParams().get("code");
  const { repo, settings } = useData();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!code) return;
    repo.listOrders().then((os) => setOrder(os.find((o) => o.code === code) ?? null));
  }, [repo, code]);

  const url = order ? whatsappUrl(settings.whatsappNumber, buildOrderMessage(order, settings.brandName)) : "#";

  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <span className="bg-metal mx-auto flex h-16 w-16 items-center justify-center rounded-full text-bordo"><IconCheck width={32} height={32} /></span>
      <h1 className="font-display mt-6 text-5xl text-bordo md:text-6xl">¡Gracias por tu pedido!</h1>
      {code && <p className="mt-3 text-sm uppercase tracking-[0.2em] text-oro-oscuro">Pedido {code}</p>}
      <p className="mt-6 leading-relaxed text-beige">
        {isCatalogPreview ? "Pedido de prueba guardado únicamente en este navegador. No se ha enviado a Amolí." : <>Ya reservamos tus prendas. <strong className="text-bordo">Último paso:</strong> envía el mensaje por WhatsApp para que lo confirmemos contigo. Si no se abrió automáticamente, usa el botón.</>}
      </p>
      {order && (
        <>
          {!isCatalogPreview && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-8 w-full !min-h-14">
            <IconWhatsApp width={22} height={22} /> Enviar pedido por WhatsApp
          </a>}
          <div className="mt-8 rounded-2xl border border-linea bg-papel p-5 text-left text-sm">
            <p className="font-semibold text-bordo">Resumen</p>
            <ul className="mt-3 space-y-1.5 text-beige">
              {order.items.map((i) => (
                <li key={i.variantId} className="flex justify-between gap-3"><span>{i.qty} × {i.name} ({i.color}, {i.size})</span><span>{colones(i.price * i.qty)}</span></li>
              ))}
            </ul>
            <div className="hairline-metal my-4" />
            <p className="flex justify-between font-semibold text-bordo"><span>Total</span><span>{colones(order.total)}</span></p>
            {!isCatalogPreview && order.payment === "sinpe" && (
              <p className="mt-4 rounded-xl bg-arena/60 p-3 text-[0.82rem] text-bordo">
                Cuando confirmemos, podrás pagar por {PAYMENT_LABEL.sinpe} al <strong>{settings.sinpeNumber}</strong> ({settings.sinpeName}).
              </p>
            )}
          </div>
        </>
      )}
      <Link href="/tienda" className="btn btn-outline mt-8">Seguir comprando</Link>
    </div>
  );
}

export default function GraciasPage() {
  return (
    <Suspense fallback={null}>
      <Thanks />
    </Suspense>
  );
}
