"use client";

import Image from "next/image";
import Link from "next/link";
import { OptionSwitcher } from "@/components/OptionSwitcher";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { IconInstagram, IconRuler, IconSwap, IconTruck, Star } from "@/components/ui";
import { colones } from "@/lib/format";
import { useData } from "@/lib/state/data";

const CATS = [
  { id: "sets", label: "Sets", img: "/brand/set-borgona.jpg", pos: "50% 20%" },
  { id: "leggings", label: "Leggings", img: "/brand/tela-logo.jpg", pos: "50% 50%" },
  { id: "tops", label: "Tops y bras", img: "/brand/top-rosa.jpg", pos: "50% 30%" },
  { id: "enterizos", label: "Enterizos", img: "/brand/enterizo.jpg", pos: "50% 15%" },
];

export default function VersionA() {
  const { products, settings, loading } = useData();
  const featured = products.filter((p) => p.active && p.featured).slice(0, 4);
  const fresh = products.filter((p) => p.active && p.isNew).slice(0, 4);

  return (
    <>
      <OptionSwitcher current="A" />
      {/* HERO */}
      <section className="relative overflow-hidden bg-papel">
        <div className="mx-auto grid min-h-[calc(100dvh-110px)] max-w-7xl md:grid-cols-[1fr_1.15fr]">
          <div className="relative z-10 order-2 flex flex-col justify-center px-6 pb-16 pt-10 md:order-1 md:px-8 md:py-20">
            <Star size={42} className="twinkle rise" />
            <p className="eyebrow rise rise-2 mt-6">Activewear premium · Hecho en Costa Rica</p>
            <h1 className="font-display rise rise-2 mt-4 text-[2.9rem] leading-[1.02] text-bordo sm:text-6xl lg:text-[4.6rem]">
              Del gym al brunch,<br />
              <span className="text-metal">con elegancia.</span>
            </h1>
            <p className="rise rise-3 mt-6 max-w-md text-[1.02rem] leading-relaxed text-beige">
              Ropa deportiva pensada para tu cuerpo real y tu vida real. Cómoda para moverte, elegante para todo lo demás. Tallas XS a XL.
            </p>
            <div className="rise rise-3 mt-9 flex flex-wrap gap-3">
              <Link href="/tienda" className="btn btn-primary">Comprar ahora</Link>
              <Link href="/tienda?cat=sets" className="btn btn-outline">Ver sets</Link>
            </div>
            <p className="rise rise-3 mt-8 flex items-center gap-2 text-[0.8rem] text-beige">
              <IconTruck width={18} height={18} /> Envío gratis desde {colones(settings.shipping.freeThreshold)}
            </p>
          </div>
          <div className="relative order-1 h-[58vw] min-h-[300px] md:order-2 md:h-auto">
            <Image src="/brand/hero.jpg" alt="Mujer estirándose con top y legging AMOLÍ en color berry" fill priority sizes="(max-width:768px) 100vw, 58vw" className="object-cover object-[70%_center]" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-papel/40 via-transparent to-transparent md:from-papel/70" />
          </div>
        </div>
      </section>

      {/* CONFIANZA */}
      <section className="border-y border-linea bg-crema">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-6 py-8 md:grid-cols-4 md:px-8">
          {[
            [IconTruck, "Envíos a todo el país", `Gratis desde ${colones(settings.shipping.freeThreshold)}`],
            [IconSwap, "Cambio de talla gratis", "Durante 7 días"],
            [IconRuler, "Tallas para todas", "De XS a XL, con guía clara"],
            [Star, "Hecho en Costa Rica", "Calidad premium y accesible"],
          ].map(([Ic, t, s], i) => {
            const I = Ic as React.ComponentType<{ width?: number; height?: number; size?: number }>;
            return (
              <li key={i} className="flex items-start gap-3 md:justify-center">
                <span className="mt-0.5 text-oro-oscuro">{i === 3 ? <I size={24} /> : <I width={24} height={24} />}</span>
                <span>
                  <span className="block text-[0.82rem] font-semibold text-bordo">{t as string}</span>
                  <span className="block text-[0.78rem] text-beige">{s as string}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* CATEGORÍAS */}
      <section className="mx-auto max-w-7xl px-6 py-20 md:px-8">
        <Heading eyebrow="Explora" title="Encuentra tu pieza" />
        <div className="no-scrollbar -mx-6 mt-10 flex snap-x gap-4 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
          {CATS.map((c) => (
            <Link key={c.id} href={`/tienda?cat=${c.id}`} className="group relative aspect-[3/4] w-[62%] shrink-0 snap-start overflow-hidden rounded-2xl md:w-auto">
              <Image src={c.img} alt="" fill sizes="(max-width:768px) 62vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" style={{ objectPosition: c.pos }} />
              <div className="absolute inset-0 bg-gradient-to-t from-bordo/85 via-bordo/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="font-display text-3xl text-white">{c.label}</p>
                <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-oro-claro">Ver colección →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* DESTACADOS */}
      <section className="mx-auto max-w-7xl px-6 pb-20 md:px-8">
        <Heading eyebrow="Las favoritas" title="Lo más querido" />
        <div className="mt-10">
          {loading ? (
            <ProductGridSkeleton />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
              {featured.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 2} />
              ))}
            </div>
          )}
        </div>
        <div className="mt-12 text-center">
          <Link href="/tienda" className="btn btn-outline">Ver toda la tienda</Link>
        </div>
      </section>

      {/* EDITORIAL */}
      <section className="relative overflow-hidden bg-bordo text-white">
        <div className="pattern-stars absolute inset-0 opacity-25" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src="/brand/bolsa.jpg" alt="Empaque premium AMOLÍ negro con estrella en oro rosa" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          </div>
          <div>
            <p className="eyebrow !text-oro">Hecha para ti</p>
            <h2 className="font-display mt-4 text-5xl leading-tight text-oro-claro md:text-6xl">Premium no significa inalcanzable.</h2>
            <p className="mt-6 max-w-md leading-relaxed text-white/80">
              Telas de calidad, acabados en oro rosa y un empaque que se siente como un regalo. Todo a un precio pensado para la mujer costarricense — sin competir con el fast fashion, sino con experiencia.
            </p>
            <Link href="/nosotras" className="btn btn-metal mt-8">Conoce AMOLÍ</Link>
          </div>
        </div>
      </section>

      {/* NUEVO */}
      {fresh.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-20 md:px-8">
          <Heading eyebrow="Recién llegadas" title="Lo nuevo" />
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {fresh.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* CÓMO COMPRAR */}
      <section className="bg-arena/60">
        <div className="mx-auto max-w-5xl px-6 py-20 md:px-8">
          <Heading eyebrow="Muy fácil" title="Comprar en 3 pasos" />
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              ["1", "Elige tu pieza y tu talla", "Mira la disponibilidad al instante y usa la guía de tallas si tienes dudas."],
              ["2", "Agrégala al carrito", "Completa tus datos de entrega: te toma menos de un minuto."],
              ["3", "Envía tu pedido por WhatsApp", "Te abrimos el chat con tu pedido listo. Confirmamos contigo y coordinamos pago y entrega."],
            ].map(([n, t, d]) => (
              <li key={n} className="text-center">
                <span className="font-display text-metal text-6xl">{n}</span>
                <h3 className="mt-2 font-semibold text-bordo">{t}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-beige">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* COMUNIDAD */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center md:px-8">
        <Star size={36} className="twinkle mx-auto" />
        <h2 className="font-display mt-4 text-4xl text-bordo md:text-5xl">Únete a la comunidad AMOLÍ</h2>
        <p className="mx-auto mt-4 max-w-md text-beige">Inspiración, lanzamientos y mujeres reales moviéndose con elegancia. Etiquétanos con #AmoliCR.</p>
        <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-8">
          <IconInstagram width={18} height={18} /> @{settings.instagram}
        </a>
      </section>
    </>
  );
}

function Heading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-display mt-3 text-4xl text-bordo md:text-5xl">{title}</h2>
      <div className="hairline-metal mx-auto mt-5 w-24" />
    </div>
  );
}
