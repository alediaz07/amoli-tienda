"use client";

import Link from "next/link";
import { colones } from "@/lib/format";
import type { Product } from "@/lib/types";
import { catalogPrice, setHasStock } from "@/lib/sets";
import { useData } from "@/lib/state/data";
import { ProductImage } from "./ProductImage";
import { useAutoPhotoPreview } from "./useAutoPhotoPreview";

export function availability(p: Product, products: Product[] = []): "agotado" | "ultimas" | "ok" {
  if (p.setConfig) return setHasStock(p, products) ? "ok" : "agotado";
  const anyPre = p.variants.some((v) => v.preorder);
  const total = p.variants.reduce((s, v) => s + v.stock, 0);
  if (total === 0 && !anyPre) return "agotado";
  if (total > 0 && total <= 8) return "ultimas";
  return "ok";
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { products } = useData();
  const status = availability(product, products);
  const price = (product.setConfig ? "Desde " : "") + colones(catalogPrice(product, products));
  const colors = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()).filter(([name]) => !(product.id === "p4" && name === "Dusty pink" && !product.colorImages?.[name]?.length));
  const preview = useAutoPhotoPreview(product.images.length);
  return (
    <Link
      href={`/producto/${product.slug}`}
      onMouseEnter={preview.startMouse}
      onMouseLeave={preview.stopMouse}
      onTouchStart={preview.startTouch}
      onClick={(event) => {
        if (preview.consumeTouchClick()) event.preventDefault();
      }}
      onFocus={preview.focus}
      onBlur={preview.blur}
      className="group block min-w-0"
      aria-label={`${product.name}, ${price}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-arena">
        <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]">
          {product.images.map((src, index) => (index === 0 || preview.hovering || preview.activePhoto === index) && (
            <div key={`${src}:${index}`} className={`absolute inset-0 transition-opacity duration-500 ${preview.activePhoto === index ? "opacity-100" : "opacity-0"}`}>
              <ProductImage src={src} alt={index === 0 ? product.name : ""} priority={priority && index === 0} eager={preview.hovering} />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-2 top-2 flex sm:inset-x-3 sm:top-3 flex-col items-start gap-1.5">
          {product.isNew && <span className="rounded-full bg-bordo px-2 py-1 text-[0.58rem] sm:px-3 sm:text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white">Nuevo</span>}
          {status === "ultimas" && <span className="rounded-full bg-papel/95 px-2 py-1 text-[0.58rem] sm:px-3 sm:text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-oro-oscuro">Últimas unidades</span>}
          {status === "agotado" && <span className="rounded-full bg-tinta/85 px-2 py-1 text-[0.58rem] sm:px-3 sm:text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-white">Agotado</span>}
        </div>
        {status === "agotado" && <div className="absolute inset-0 bg-papel/40" />}
      </div>
      <div className="mt-3 px-1">
        <h3 className="break-words text-[0.9rem] font-medium leading-snug sm:text-[0.95rem] text-bordo">{product.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-[0.8rem] text-beige">{product.tagline}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="flex flex-wrap items-baseline gap-x-2 text-[0.95rem]">
            <span className="font-semibold text-bordo">{price}</span>
            {product.compareAt && (
              <span className="text-[0.8rem] text-beige line-through">{colones(product.compareAt)}</span>
            )}
          </p>
          <div className="flex -space-x-1" aria-label={`${colors.length} colores`}>
            {colors.slice(0, 5).map(([name, hex]) => (
              <span key={name} title={name} className="h-4 w-4 rounded-full border border-white shadow-sm ring-1 ring-linea" style={{ background: hex }} />
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ProductGridSkeleton({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[4/5] animate-pulse rounded-2xl bg-arena" />
          <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-arena" />
          <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-arena" />
        </div>
      ))}
    </div>
  );
}

