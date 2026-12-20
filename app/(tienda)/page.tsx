"use client";

import Link from "next/link";
import { LookBuilder } from "@/components/LookBuilder";
import { SpinLook } from "@/components/SpinLook";
import { ProductGridSkeleton } from "@/components/ProductCard";
import { SiteImage } from "@/components/SiteImage";
import { Star } from "@/components/ui";
import { colones } from "@/lib/format";
import { DEFAULT_SITE_IMAGES } from "@/lib/seed";
import { CatalogLoadError, useData } from "@/lib/state/data";

export default function Home() {
  const { products, settings, loading, error } = useData();
  const img = { ...DEFAULT_SITE_IMAGES, ...settings.siteImages };

  return (
    <div className="w-full min-w-0 max-w-full bg-[#1c0009] text-white">
      {/* ───────── PORTADA ───────── */}
      <section className="hero-section relative flex min-h-[clamp(460px,82svh,720px)] md:min-h-[calc(156dvh-4rem)] lg:min-h-[calc(156dvh-76px)] items-end overflow-hidden bg-bordo">
        <SiteImage
          src={img.hero}
          alt="Modelo AMOLÍ"
          priority
          className="hero-photo hero-position-wide"
          style={{ objectPosition: `${img.heroFocusX}% ${img.heroFocusY}%` }}
        />
        <div className="hero-mobile-overlay pointer-events-none absolute inset-0 z-[1]" />
        <div className="hero-copy relative z-10 mx-auto w-full min-w-0 max-w-[1500px] px-4 pb-10 pt-24 sm:px-6 md:px-12 md:pb-24 md:pt-32">
          <Star size={38} className="twinkle hidden md:block" />
          <p
            className="hero-kicker hero-dark-copy mt-4 inline-block max-w-full rounded-full px-3 py-1.5 text-center text-[0.55rem] font-semibold uppercase tracking-[0.18em] shadow-[0_8px_24px_-14px_rgba(57,0,15,0.65)] sm:px-5 sm:py-2 sm:text-[0.68rem] sm:tracking-[0.25em] md:mt-6 md:text-[0.82rem] md:tracking-[0.5em]"
            style={{ background: "linear-gradient(120deg, #b97e69, #e9b9a3 45%, #c48b76)" }}
          >
            Activewear premium · Hecho en Costa Rica
          </p>
          <h1 className="hero-heading mt-4 text-[clamp(2.45rem,10.5vw,3rem)] font-light uppercase leading-[0.88] tracking-[-0.02em] sm:text-[clamp(1.8rem,7.5vw,7rem)] md:mt-5">
            Move with
            <br />
            <span className="hero-dark-copy font-display font-semibold normal-case tracking-normal text-bordo">Elegance.</span>
          </h1>
          <div className="hero-actions mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-10">
            <a href="#coleccion" className="hero-cta btn btn-metal !min-h-9 !px-4 !text-[0.62rem] !tracking-[0.1em] sm:!min-h-12 sm:!px-7 sm:!text-[0.78rem] sm:!tracking-[0.16em]">
              Ver la colección <span aria-hidden>→</span>
            </a>
            <span className="hero-sizes hero-dark-copy text-[0.86rem] font-semibold uppercase tracking-[0.2em] text-bordo sm:text-[0.72rem] sm:tracking-[0.25em]">Tallas XS–XL</span>
          </div>
        </div>
      </section>

      {/* ───────── LETRERO ───────── */}
      <div className="w-full min-w-0 max-w-full overflow-hidden border-y border-white/10 py-5" aria-hidden>
        <div className="flex w-max animate-[marquee_30s_linear_infinite] gap-10 whitespace-nowrap text-[0.78rem] font-medium uppercase tracking-[0.4em] text-oro">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10">
              {["Made to empower", "Move with elegance", "Del gym al brunch", "Premium accesible", "Hecho en Costa Rica"].map((t) => (
                <span key={t} className="flex items-center gap-10">{t} <Star size={16} /></span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ───────── COLECCIÓN: elige tu look (fotos reales) ───────── */}
      {/* ───────── PASARELA: giro 360° del look ───────── */}
      {!loading && products.find((p) => p.id === "p3" && p.active) && <SpinLook product={products.find((p) => p.id === "p3")!} />}

      <section id="coleccion" className="scroll-mt-16 lg:scroll-mt-[76px]">
        {error && loading ? <div className="bg-[#f4efea] px-4 py-12"><CatalogLoadError /></div> : loading ? (
          <div className="bg-[#f4efea] px-4 py-24"><ProductGridSkeleton n={4} /></div>
        ) : (
          <LookBuilder products={products} />
        )}
      </section>

      {/* ───────── MANIFIESTO ───────── */}
      <section className="relative overflow-hidden bg-[#39000f]">
        <div className="pattern-stars absolute inset-0 opacity-[0.12]" />
        <div className="relative mx-auto grid max-w-[1500px] items-center gap-8 px-5 py-14 md:gap-12 md:grid-cols-[1.1fr_1fr] md:px-12 md:py-36">
          <blockquote>
            <p className="font-display text-[clamp(2rem,5vw,4.4rem)] leading-[1.08] text-oro-claro">“Premium no significa inalcanzable. Es ropa para ti, hoy, como eres.”</p>
            <p className="mt-8 max-w-md leading-relaxed text-white/70">Telas de calidad, acabados en oro rosa y un empaque que se siente como un regalo. Diseñada para cuerpos reales.</p>
            <Link href="/nosotras" className="mt-8 inline-block border-b border-oro pb-1 text-[0.72rem] uppercase tracking-[0.3em] text-oro-claro">Nuestra historia →</Link>
          </blockquote>
          <div className="relative aspect-[4/3]">
            <SiteImage src={img.manifesto} alt="Empaque AMOLÍ" sizes="(max-width:768px) 100vw, 50vw" />
            <div className="pointer-events-none absolute -bottom-4 -left-4 h-full w-full border border-oro/60" />
          </div>
        </div>
      </section>

      {/* ───────── CIFRAS ───────── */}
      <section className="mx-auto grid max-w-[1500px] divide-y divide-white/10 px-6 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-12">
        {[
          ["XS — XL", "Tallas para cuerpos reales"],
          ["Costa Rica", "Envíos a todo el país"],
          ["7 días", "Primer cambio de talla gratis"],
        ].map(([n, t]) => (
          <div key={t} className="py-14 text-center">
            <p className="font-display text-metal text-5xl md:text-6xl">{n}</p>
            <p className="mt-3 text-[0.7rem] uppercase tracking-[0.3em] text-white/60">{t}</p>
          </div>
        ))}
      </section>

      {/* ───────── CÓMO COMPRAR ───────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:px-12 md:py-24">
          <p className="text-center text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro">Muy fácil</p>
          <h2 className="mt-4 text-center text-[clamp(2rem,5vw,3.6rem)] font-light uppercase leading-none">Comprar en <span className="font-display text-metal font-semibold normal-case">3 pasos</span></h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              ["1", "Elige tu pieza y tu talla", "Toca una talla y se agrega al carrito. Ves la disponibilidad al instante."],
              ["2", "Completa tus datos", "Entrega y forma de pago en menos de un minuto."],
              ["3", "Confirma por WhatsApp", "Te abrimos el chat con tu pedido listo. Nosotras coordinamos pago y entrega."],
            ].map(([n, t, d]) => (
              <li key={n} className="text-center">
                <span className="font-display text-metal text-7xl">{n}</span>
                <h3 className="mt-2 text-[0.85rem] font-semibold uppercase tracking-[0.16em]">{t}</h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/60">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── PREGUNTAS FRECUENTES ───────── */}
      <section className="mx-auto max-w-3xl px-6 pb-24 md:px-12">
        <h2 className="text-center text-[clamp(1.8rem,4vw,2.8rem)] font-light uppercase">Preguntas <span className="font-display text-metal font-semibold normal-case">frecuentes</span></h2>
        <div className="mt-10 space-y-3">
          {[
            ["¿Cómo sé mi talla?", "Tenemos una guía con medidas de busto, cintura y cadera. Si estás entre dos tallas, elige la mayor. Y tu primer cambio es gratis."],
            ["¿Cuánto tarda el envío?", `GAM: 1–2 días hábiles (${colones(settings.shipping.gamFee)}). Resto del país: 3–5 días (${colones(settings.shipping.restoFee)}).`],
            ["¿Cómo pago?", "Por SINPE Móvil, transferencia o contra entrega en el GAM. Te damos los datos por WhatsApp al confirmar."],
            ["¿Puedo cambiar mi pedido?", "Sí: cambio de talla gratis durante 7 días, con la prenda sin usar y con etiquetas."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-white/12 p-5 transition open:border-oro/50 open:bg-white/[0.04]">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium uppercase tracking-[0.12em]">
                {q}
                <span className="text-2xl font-light text-oro transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-white/65">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ───────── CIERRE ───────── */}
      <section className="border-t border-white/10 px-5 py-16 text-center md:py-28">
        <Star size={40} className="twinkle mx-auto" />
        <h2 className="mt-6 text-[clamp(2.4rem,7vw,6rem)] font-light uppercase leading-none">Elige tu <span className="font-display text-metal font-semibold normal-case">pieza</span></h2>
        <a href="#coleccion" className="btn btn-metal mt-10">Volver a la colección</a>
      </section>

      <style>{`
        @keyframes marquee{to{transform:translateX(-50%)}}
        @media (max-width: 767px) {
          .hero-section { min-height: calc(100svh - 64px) !important; }
          .hero-photo {
            object-fit: contain !important;
            object-position: center top !important;
          }
          .hero-mobile-overlay {
            background: linear-gradient(
              to bottom,
              transparent 39%,
              rgba(57, 0, 15, .08) 48%,
              rgba(57, 0, 15, .78) 65%,
              #240008 82%,
              #1c0009 100%
            );
          }
          .hero-copy {
            padding: 52svh 1.25rem 2.5rem;
            text-align: center;
          }
          .hero-kicker {
            margin-top: 0;
            padding: 0;
            border-radius: 0;
            background: none !important;
            box-shadow: none;
            color: #f0cdbb !important;
            font-size: .62rem;
            letter-spacing: .23em;
          }
          .hero-heading {
            margin-top: 1.1rem;
            color: #f0cdbb;
            font-family: var(--font-wintertime), Georgia, serif;
            font-size: clamp(3.25rem, 15.5vw, 4.5rem);
            font-style: italic;
            font-weight: 600;
            line-height: .84;
            text-shadow: 0 8px 28px rgba(28, 0, 9, .45);
          }
          .hero-heading .hero-dark-copy {
            color: #f0cdbb !important;
          }
          .hero-actions {
            flex-direction: column;
            flex-wrap: nowrap;
            gap: 1.35rem;
            margin-top: 1.75rem;
          }
          .hero-sizes {
            order: 1;
            color: #f0cdbb !important;
            font-size: .76rem;
            letter-spacing: .28em;
          }
          .hero-cta {
            order: 2;
            width: min(100%, 22rem);
            min-height: 3.35rem !important;
            padding-inline: 1.5rem !important;
            background: linear-gradient(120deg, #5e0d25, #8d1739 52%, #5e0d25) !important;
            color: #f8d9c8 !important;
            font-size: .78rem !important;
            letter-spacing: .13em !important;
            box-shadow: 0 16px 34px -18px rgba(0, 0, 0, .72);
          }
          .hero-cta span {
            font-size: 1.35rem;
            font-weight: 300;
          }
        }
        @media (min-width: 768px) {
          .hero-section { align-items: flex-start; }
          .hero-position-wide { object-position: 65% 35% !important; }
          .hero-mobile-overlay {
            background:
              linear-gradient(to right, rgba(28, 0, 9, .52) 0%, rgba(57, 0, 15, .2) 36%, transparent 68%),
              linear-gradient(to top, rgba(28, 0, 9, .48) 0%, transparent 38%);
          }
          .hero-copy {
            padding-top: clamp(3.5rem, 7vh, 6rem);
            padding-bottom: clamp(3.5rem, 7vh, 7rem);
          }
          .hero-kicker {
            margin-top: 0;
            padding: 0;
            border-radius: 0;
            background: none !important;
            box-shadow: none;
            color: #f0cdbb !important;
            font-size: clamp(.7rem, 1vw, .95rem);
            letter-spacing: .32em;
          }
          .hero-heading {
            margin-top: 1.25rem;
            color: #f0cdbb;
            font-family: var(--font-wintertime), Georgia, serif;
            font-size: clamp(5rem, 8.4vw, 9rem);
            font-style: italic;
            font-weight: 600;
            line-height: .78;
            text-shadow: 0 10px 34px rgba(28, 0, 9, .48);
          }
          .hero-heading .hero-dark-copy {
            color: #f0cdbb !important;
          }
          .hero-actions {
            align-items: flex-start;
            flex-direction: column;
            gap: 1.5rem;
            margin-top: 2.2rem;
          }
          .hero-sizes {
            order: 1;
            color: #f0cdbb !important;
            font-size: clamp(.78rem, 1vw, 1rem);
            letter-spacing: .3em;
          }
          .hero-cta {
            order: 2;
            min-width: 19rem;
            min-height: 3.6rem !important;
            padding-inline: 2rem !important;
            background: linear-gradient(120deg, #4f071a, #7d1533 50%, #4f071a) !important;
            color: #f8d9c8 !important;
            font-size: .8rem !important;
            letter-spacing: .14em !important;
            box-shadow: 0 18px 36px -18px rgba(28, 0, 9, .8);
          }
        }
      `}</style>
    </div>
  );
}
