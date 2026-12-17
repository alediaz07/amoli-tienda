"use client";

import Link from "next/link";
import { colones } from "@/lib/format";
import { useData } from "@/lib/state/data";
import { catalogPrice } from "@/lib/sets";
import { useCart } from "@/lib/state/cart";
import type { Product } from "@/lib/types";
import { availability } from "./ProductCard";
import { Logo } from "./Logo";
import { ProductImage } from "./ProductImage";
import { useAutoPhotoPreview } from "./useAutoPhotoPreview";

/** Tarjeta del inicio: foto con zoom al pasar el cursor, segunda foto, y compra rápida por talla. */
export function HomeProductCard({ product: p, priority = false }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const preview = useAutoPhotoPreview(p.images.length);
  const { products } = useData();
  const status = availability(p, products);
  const price = (p.setConfig ? "Desde " : "") + colones(catalogPrice(p, products));
  const colors = Array.from(new Map(p.variants.map((v) => [v.color, v.colorHex])).entries()).filter(([name]) => !(p.id === "p4" && name === "Dusty pink" && !p.colorImages?.[name]?.length));

  const firstColor = colors[0]?.[0];
  const sizes = p.variants.filter((v) => v.color === firstColor);

  return (
    <article className="group">
      <Link
        href={`/producto/${p.slug}`}
        onMouseEnter={preview.startMouse}
        onMouseLeave={preview.stopMouse}
        onTouchStart={preview.startTouch}
        onClick={(event) => {
          if (preview.consumeTouchClick()) event.preventDefault();
        }}
        onFocus={preview.focus}
        onBlur={preview.blur}
        className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#2a0510]"
        aria-label={`${p.name}, ${price}`}
      >
        <div className="absolute inset-0 transition-transform duration-[900ms] ease-out group-hover:scale-[1.07]">
          {p.images.map((src, index) => (index === 0 || preview.hovering || preview.activePhoto === index) && (
            <div key={`${src}:${index}`} className={`absolute inset-0 transition-opacity duration-500 ${preview.activePhoto === index ? "opacity-100" : "opacity-0"}`}>
              <ProductImage src={src} alt={index === 0 ? p.name : ""} priority={priority && index === 0} eager={preview.hovering} sizes="(max-width:768px) 50vw, 25vw" />
            </div>
          ))}
        </div>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {p.isNew && <span className="bg-metal rounded-full px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-bordo">Nuevo</span>}
          {status === "ultimas" && <span className="rounded-full bg-black/60 px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-oro-claro backdrop-blur">Últimas unidades</span>}
          {status === "agotado" && <span className="rounded-full bg-white/90 px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-bordo">Agotado</span>}
        </div>
        {status === "agotado" && <div className="absolute inset-0 bg-[#1c0009]/55" />}
      </Link>

      <div className="mt-3.5 px-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <Link href={`/producto/${p.slug}`} className="text-[0.8rem] font-medium uppercase tracking-[0.14em] text-white hover:text-oro-claro">{p.name}</Link>
          <p className="text-metal shrink-0 font-semibold">{price}</p>
        </div>
        {p.setConfig ? <Link href={`/producto/${p.slug}`} className="mt-3 inline-block text-sm text-white underline">Arma tu set →</Link> : <>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex -space-x-1">
            {colors.slice(0, 5).map(([n, hex]) => (
              <span key={n} title={n} className="h-3.5 w-3.5 rounded-full ring-1 ring-white/40" style={{ background: hex }} />
            ))}
          </div>
          <span className="text-[0.7rem] text-white/50">{colors.length} {colors.length === 1 ? "color" : "colores"}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={`Agregar ${p.name} por talla`}>
          {sizes.map((v) => {
            const out = v.stock === 0 && !v.preorder;
            return (
              <button
                key={v.id}
                disabled={out}
                onClick={() => add(p, v)}
                aria-label={`Agregar ${p.name}, talla ${v.size}${out ? ", agotada" : ""}`}
                className="h-8 min-w-8 rounded-full border border-white/25 bg-bordo px-2 text-[0.7rem] font-semibold text-white transition-transform enabled:hover:scale-105 enabled:active:scale-110 focus-visible:ring-2 focus-visible:ring-oro-claro focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through motion-reduce:transition-none"
              >
                {v.size}
              </button>
            );
          })}
        </div>
        </>}
      </div>
    </article>
  );
}

/** Mosaico decorativo de marca: solo el patrón de estrellas con el logo. Se intercala entre productos. */
export function BrandTile({ href = "/nosotras", label = "Conoce AMOLÍ" }: { href?: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#39000f]">
      <div className="pattern-stars absolute inset-0 opacity-50 transition-transform duration-[900ms] ease-out group-hover:scale-[1.12]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(57,0,15,.9)_0%,rgba(57,0,15,.55)_38%,transparent_72%)]" />
      <div className="absolute inset-0 flex items-center justify-center transition-transform duration-[900ms] ease-out group-hover:scale-[1.07]">
        <Logo variant="white" height={64} href={null} />
      </div>
    </Link>
  );
}

