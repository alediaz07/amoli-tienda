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
        <div className="relative mx-auto max-w-4xl px-6 py-24 text-center md:py-32">
          <Star size={48} className="twinkle mx-auto" />
          <p className="eyebrow mt-6 !text-oro">AMOLÍ</p>
          <h1 className="font-display mt-4 text-5xl leading-tight text-oro-claro md:text-7xl">
            Movimiento con elegancia.
          </h1>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-[0.9fr_1.1fr] md:px-8 md:py-28">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
          <Image
            src="/brand/nosotras-3685-2400.webp"
            alt="Mujeres AMOLÍ con prendas de la colección"
            fill
            sizes="(max-width:768px) 100vw, 45vw"
            className="object-cover"
          />
        </div>

        <div className="space-y-5 leading-relaxed text-beige">
          <h2 className="font-display text-4xl leading-tight text-bordo md:text-5xl">
            Creemos que la ropa debe acompañarte en cada versión de ti.
          </h2>

          <p>
            Nacimos en Costa Rica con una visión: crear una marca de activewear y lifestyle que combine comodidad, elegancia y versatilidad, pensada para mujeres reales y para cada momento de su día.
          </p>

          <p>
            Diseñamos prendas que van más allá del entrenamiento, con telas de calidad, detalles especiales y estilos que te permiten sentirte cómoda, segura y auténtica donde quiera que estés.
          </p>

          <p>
            Queremos que cada mujer encuentre en AMOLÍ prendas con las que se identifique, se sienta cómoda y, sobre todo, se sienta ella misma.
          </p>

          <p>
            Porque creemos que sentirte bien contigo misma no debería ser una ocasión especial, sino parte de todos tus días.
          </p>
        </div>
      </section>

      <section className="bg-arena/60 px-6 py-16 text-center md:py-24">
        <Star size={34} className="mx-auto" />
        <p className="font-display mx-auto mt-5 max-w-4xl text-3xl leading-tight text-bordo md:text-5xl">
          AMOLÍ. DESIGNED TO MOVE. MADE TO EMPOWER.
        </p>
      </section>

      <section className="px-6 py-20 text-center">
        <Link href="/tienda" className="btn btn-primary">Descubre la colección</Link>
      </section>
    </>
  );
}
