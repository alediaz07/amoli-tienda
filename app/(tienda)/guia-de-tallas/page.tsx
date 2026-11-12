import type { Metadata } from "next";
import Link from "next/link";
import { SizeTable } from "@/components/SizeGuide";

export const metadata: Metadata = { title: "Guía de tallas" };

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <p className="eyebrow text-center">Encuentra tu ajuste</p>
      <h1 className="font-display mt-3 text-center text-5xl text-bordo md:text-6xl">Guía de tallas</h1>
      <div className="hairline-metal mx-auto mt-5 w-24" />
      <p className="mx-auto mt-8 max-w-xl text-center leading-relaxed text-beige">
        AMOLÍ está diseñada para cuerpos reales. Usa esta tabla como referencia y, si estás entre dos tallas, elige la mayor para más comodidad.
      </p>
      <div className="mt-10"><SizeTable /></div>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          ["Busto", "Mide alrededor de la parte más ancha del pecho, con la cinta paralela al piso."],
          ["Cintura", "Mide en la parte más angosta del torso, generalmente sobre el ombligo."],
          ["Cadera", "Mide alrededor de la parte más ancha de la cadera y glúteos."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-papel p-5">
            <h2 className="font-semibold text-bordo">{t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-beige">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 rounded-2xl bg-bordo p-8 text-center text-white">
        <p className="font-display text-3xl text-oro-claro">¿Sigues con dudas?</p>
        <p className="mt-2 text-sm text-white/80">Tu primer cambio de talla es gratis durante 7 días.</p>
        <Link href="/tienda" className="btn btn-metal mt-6">Ir a la tienda</Link>
      </div>
    </div>
  );
}
