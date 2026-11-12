import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Star } from "@/components/ui";

export const metadata: Metadata = { title: "Nosotras" };

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-bordo text-white">
        <div className="pattern-stars absolute inset-0 opacity-[0.12]" />
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center md:py-32">
          <Star size={48} className="twinkle mx-auto" />
          <p className="eyebrow mt-6 !text-oro">Nuestra historia</p>
          <h1 className="font-display mt-4 text-5xl leading-tight text-oro-claro md:text-7xl">Made to Empower.<br />Move with Elegance.</h1>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:px-8">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
          <Image src="/brand/set-borgona.jpg" alt="Modelo con set AMOLÍ en color berry" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
        </div>
        <div className="space-y-5 leading-relaxed text-beige">
          <h2 className="font-display text-4xl text-bordo md:text-5xl">La mujer real, primero.</h2>
          <p>AMOLÍ es una marca de activewear y lifestyle premium y accesible, creada para transformar la ropa deportiva en una expresión de elegancia, confianza y movimiento.</p>
          <p>Elegante, cómoda y pensada para acompañarte del gym al brunch. Porque tu día no se detiene, y tu ropa tampoco debería.</p>
          <p>Creemos en las telas de calidad, los acabados que se sienten especiales —como nuestro logo en oro rosa— y en un precio justo. Premium no significa inalcanzable.</p>
        </div>
      </section>

      <section className="bg-arena/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-3 md:px-8">
          {[
            ["Hecha para tu vida real", "Diseñada para cuerpos reales, con tallas que abrazan y telas que no se transparentan."],
            ["Premium accesible", "Calidad y acabados de marca internacional, a un precio pensado para Costa Rica."],
            ["De Costa Rica, para Costa Rica", "Entendemos el clima, el estilo de vida y el presupuesto de la mujer costarricense."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-papel p-7 text-center">
              <Star size={30} className="mx-auto" />
              <h3 className="font-display mt-3 text-3xl text-bordo">{t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-beige">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 py-20 text-center">
        <Link href="/tienda" className="btn btn-primary">Descubre la colección</Link>
      </section>
    </>
  );
}
