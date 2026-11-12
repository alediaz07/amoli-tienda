"use client";

import Link from "next/link";
import { colones } from "@/lib/format";
import { useData } from "@/lib/state/data";

export default function ShippingPage() {
  const { settings } = useData();
  const s = settings.shipping;
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <p className="eyebrow text-center">Compra con confianza</p>
      <h1 className="font-display mt-3 text-center text-5xl text-bordo md:text-6xl">Envíos y cambios</h1>
      <div className="hairline-metal mx-auto mt-5 w-24" />

      <section id="como-comprar" className="mt-12">
        <H>Cómo comprar</H>
        <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-beige">
          <li>Elige tu pieza, color y talla.</li>
          <li>Agrégala al carrito y completa tus datos de entrega.</li>
          <li>Presiona <strong className="text-bordo">Enviar pedido por WhatsApp</strong>: se abre el chat con tu pedido listo.</li>
          <li>Nosotras confirmamos contigo, te damos los datos de pago (SINPE Móvil, transferencia o contra entrega en el GAM) y despachamos.</li>
        </ol>
      </section>

      <section className="mt-12">
        <H>Envíos</H>
        <div className="mt-4 overflow-hidden rounded-xl border border-linea text-sm">
          {[
            ["Gran Área Metropolitana", "1–2 días hábiles", colones(s.gamFee)],
            ["Resto del país", "3–5 días hábiles", colones(s.restoFee)],
            ["Retiro en punto aliado", "A coordinar", s.retiroFee === 0 ? "Gratis" : colones(s.retiroFee)],
          ].map(([a, b, c], i) => (
            <div key={a} className={`grid grid-cols-3 gap-2 px-4 py-3.5 ${i % 2 ? "bg-arena/40" : "bg-papel"}`}>
              <span className="font-medium text-bordo">{a}</span><span className="text-beige">{b}</span><span className="text-right text-bordo">{c}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-arena/60 p-4 text-sm text-bordo">🎁 <strong>Envío gratis</strong> en compras desde {colones(s.freeThreshold)}.</p>
      </section>

      <section className="mt-12">
        <H>Cambios y devoluciones</H>
        <p className="mt-4 leading-relaxed text-beige">{settings.returnPolicy}</p>
        <p className="mt-3 leading-relaxed text-beige">Para solicitar un cambio, escríbenos por WhatsApp con tu número de pedido.</p>
      </section>

      <section className="mt-12">
        <H>Cuidado de tus prendas</H>
        <p className="mt-4 leading-relaxed text-beige">Lava a mano o en ciclo delicado con agua fría y del revés. Evita suavizante y secadora para que la tela y el logo en oro rosa duren mucho más.</p>
      </section>

      <div className="mt-14 text-center"><Link href="/tienda" className="btn btn-primary">Ir a la tienda</Link></div>
    </div>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[0.85rem] font-semibold uppercase tracking-[0.18em] text-bordo">{children}</h2>;
}
