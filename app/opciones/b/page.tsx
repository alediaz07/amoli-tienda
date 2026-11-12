"use client";

import Image from "next/image";
import Link from "next/link";
import { CartDrawer } from "@/components/CartDrawer";
import { Logo } from "@/components/Logo";
import { OptionSwitcher } from "@/components/OptionSwitcher";
import { ProductImage } from "@/components/ProductImage";
import { IconBag, Star } from "@/components/ui";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { useData } from "@/lib/state/data";
import { CATEGORIES } from "@/lib/types";

/* OPCIÓN B — «Noche Editorial»: oscura, inmersiva, fotografía a pantalla completa en dúo-tono borgoña. */
const NIGHT = "#1c0009";

export default function OptionB() {
  const { products, settings } = useData();
  const { count, setOpen } = useCart();
  const list = products.filter((p) => p.active).slice(0, 8);

  return (
    <div className="text-white" style={{ background: NIGHT }}>
      {/* HEADER */}
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-6 md:px-12">
          <nav className="hidden gap-8 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-white/80 md:flex">
            {CATEGORIES.slice(0, 3).map((c) => (
              <Link key={c.id} href={`/tienda?cat=${c.id}`} className="transition hover:text-oro-claro">{c.label}</Link>
            ))}
          </nav>
          <div className="md:absolute md:left-1/2 md:-translate-x-1/2"><Logo variant="white" height={44} /></div>
          <div className="flex items-center gap-6 text-[0.7rem] font-medium uppercase tracking-[0.3em]">
            <Link href="/tienda" className="hidden text-white/80 hover:text-oro-claro md:block">Tienda</Link>
            <button onClick={() => setOpen(true)} aria-label={`Carrito, ${count}`} className="relative p-1 text-white">
              <IconBag width={26} height={26} />
              {count > 0 && <span className="bg-metal absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[0.62rem] font-bold text-bordo">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative flex min-h-dvh items-end overflow-hidden bg-bordo">
        <Image src="/brand/set-borgona.jpg" alt="Modelo con set AMOLÍ en berry" fill priority sizes="100vw" className="object-cover object-[50%_18%] opacity-80 mix-blend-luminosity md:object-[70%_18%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1c0009] via-[#39000f]/40 to-[#39000f]/30" />
        <div className="pattern-stars absolute inset-0 opacity-20" />
        <div className="relative z-10 mx-auto w-full max-w-[1500px] px-6 pb-16 md:px-12 md:pb-24">
          <Star size={38} className="twinkle" />
          <p className="mt-6 text-[0.7rem] font-medium uppercase tracking-[0.45em] text-oro-claro">Colección · Activewear premium</p>
          <h1 className="mt-5 text-[clamp(3rem,11vw,10rem)] font-light uppercase leading-[0.88] tracking-[-0.02em]">
            Move with
            <br />
            <span className="font-display text-metal font-semibold normal-case tracking-normal">Elegance.</span>
          </h1>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link href="/tienda" className="btn btn-metal">Descubrir la colección</Link>
            <span className="text-[0.72rem] uppercase tracking-[0.25em] text-white/60">Hecho en Costa Rica · XS–XL</span>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-y border-white/10 py-5" aria-hidden>
        <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-10 whitespace-nowrap text-[0.8rem] font-medium uppercase tracking-[0.4em] text-oro">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex gap-10">
              {["Made to empower", "Move with elegance", "Del gym al brunch", "Premium accesible", "Hecho en Costa Rica"].map((t) => (
                <span key={t} className="flex items-center gap-10">{t} <Star size={16} /></span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* RIEL DE PRODUCTOS */}
      <section className="py-24 md:py-32">
        <div className="mx-auto flex max-w-[1500px] items-end justify-between px-6 md:px-12">
          <h2 className="text-[clamp(2.2rem,6vw,5rem)] font-light uppercase leading-none tracking-tight">La<br /><span className="font-display text-metal normal-case font-semibold">colección</span></h2>
          <Link href="/tienda" className="hidden border-b border-oro pb-1 text-[0.72rem] uppercase tracking-[0.3em] text-oro-claro md:block">Ver todo →</Link>
        </div>
        <div className="no-scrollbar mt-14 flex snap-x gap-5 overflow-x-auto px-6 md:gap-8 md:px-12">
          {list.map((p, i) => (
            <Link key={p.id} href={`/producto/${p.slug}`} className="group w-[72vw] shrink-0 snap-start sm:w-[42vw] md:w-[26vw] lg:w-[21vw]">
              <div className="relative aspect-[3/4] overflow-hidden bg-bordo">
                <div className="absolute inset-0 transition duration-700 group-hover:scale-105 [&_img]:mix-blend-luminosity [&_img]:opacity-90"><ProductImage src={p.images[0]} alt={p.name} sizes="30vw" /></div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c0009]/80 to-transparent" />
                <span className="font-display absolute left-4 top-3 text-5xl text-white/30">{String(i + 1).padStart(2, "0")}</span>
                <span className="absolute inset-x-4 bottom-4 translate-y-3 text-[0.7rem] uppercase tracking-[0.3em] text-oro-claro opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">Ver pieza →</span>
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-3">
                <h3 className="text-[0.85rem] font-medium uppercase tracking-[0.18em]">{p.name}</h3>
                <p className="text-metal font-semibold">{colones(p.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* MANIFIESTO */}
      <section className="relative overflow-hidden bg-[#39000f]">
        <div className="pattern-stars absolute inset-0 opacity-25" />
        <div className="relative mx-auto grid max-w-[1500px] items-center gap-12 px-6 py-24 md:grid-cols-[1.1fr_1fr] md:px-12 md:py-36">
          <blockquote>
            <p className="font-display text-[clamp(2rem,5vw,4.4rem)] leading-[1.08] text-oro-claro">“Premium no significa inalcanzable. Es ropa para ti, hoy, como eres.”</p>
            <p className="mt-8 max-w-md leading-relaxed text-white/70">Telas de calidad, acabados en oro rosa y un empaque que se siente como un regalo. Diseñada para cuerpos reales.</p>
            <Link href="/nosotras" className="mt-8 inline-block border-b border-oro pb-1 text-[0.72rem] uppercase tracking-[0.3em] text-oro-claro">Nuestra historia →</Link>
          </blockquote>
          <div className="relative aspect-[4/3]">
            <Image src="/brand/bolsa.jpg" alt="Empaque AMOLÍ" fill sizes="50vw" className="object-cover" />
            <div className="absolute -bottom-4 -left-4 h-full w-full border border-oro/60" />
          </div>
        </div>
      </section>

      {/* CIFRAS */}
      <section className="mx-auto grid max-w-[1500px] divide-y divide-white/10 px-6 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-12">
        {[
          ["XS — XL", "Tallas para cuerpos reales"],
          [colones(settings.shipping.freeThreshold), "Envío gratis desde"],
          ["7 días", "Primer cambio de talla gratis"],
        ].map(([n, t]) => (
          <div key={t} className="py-14 text-center">
            <p className="font-display text-metal text-5xl md:text-6xl">{n}</p>
            <p className="mt-3 text-[0.7rem] uppercase tracking-[0.3em] text-white/60">{t}</p>
          </div>
        ))}
      </section>

      {/* CTA + FOOTER */}
      <section className="px-6 py-28 text-center">
        <h2 className="text-[clamp(2.4rem,7vw,6rem)] font-light uppercase leading-none">Elige tu <span className="font-display text-metal font-semibold normal-case">pieza</span></h2>
        <Link href="/tienda" className="btn btn-metal mt-10">Ir a la tienda</Link>
      </section>
      <footer className="border-t border-white/10 px-6 py-8 text-center text-[0.65rem] uppercase tracking-[0.3em] text-white/40">
        © {new Date().getFullYear()} AMOLÍ Sportwear · Made to Empower. Move with Elegance.
      </footer>

      <OptionSwitcher current="B" />
      <CartDrawer />
      <style>{`@keyframes marquee{to{transform:translateX(-50%)}}`}</style>
    </div>
  );
}
