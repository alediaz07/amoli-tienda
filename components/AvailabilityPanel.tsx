"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { ALL_SIZES, CATEGORIES, type Product, type Size } from "@/lib/types";
import { IconClose } from "./ui";

/** Panel «Ver disponibilidad»: color, talla y agregar al carrito. */
export function AvailabilityPanel({ product, initialColor, onClose }: { product: Product; initialColor?: string; onClose: () => void }) {
  const { add } = useCart();
  const colors = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries());
  const [color, setColor] = useState(initialColor ?? colors[0]?.[0] ?? "");
  const [size, setSize] = useState<Size | null>(null);
  const [needSize, setNeedSize] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  const variants = product.variants.filter((v) => v.color === color);
  const sizes = ALL_SIZES.map((s) => variants.find((v) => v.size === s)).filter(Boolean) as typeof variants;
  const chosen = variants.find((v) => v.size === size);

  const addToCart = () => {
    if (!chosen) return setNeedSize(true);
    add(product, chosen, 1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={`Disponibilidad de ${product.name}`}>
      <div className="fade absolute inset-0 bg-tinta/55" onClick={onClose} />
      <div className="fade relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-crema px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 text-bordo md:max-w-md md:rounded-3xl md:p-8">
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 p-2"><IconClose /></button>
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.3em] text-oro-oscuro">{CATEGORIES.find((c) => c.id === product.category)?.singular}</p>
        <h4 className="mt-2 pr-8 text-2xl font-semibold uppercase tracking-[0.1em]">{product.name}</h4>
        <p className="mt-1 text-xl font-semibold">{colones(product.price)}</p>

        {product.setConfig ? <Link href={`/producto/${product.slug}`} onClick={onClose} className="btn btn-primary mt-6 w-full">Configurar conjunto</Link> : <>
        <p className="mt-6 text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Color <span className="font-normal normal-case tracking-normal text-bordo/60">· {color}</span></p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {colors.map(([name, hex]) => (
            <button key={name} onClick={() => { setColor(name); setSize(null); }} aria-label={name} aria-pressed={color === name} title={name} className={`h-11 w-11 rounded-full border-2 p-[3px] transition ${color === name ? "border-bordo" : "border-transparent hover:border-bordo/30"}`}>
              <span className="block h-full w-full rounded-full ring-1 ring-bordo/15" style={{ background: hex }} />
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Talla</p>
          <Link href="/guia-de-tallas" className="text-[0.72rem] text-oro-oscuro underline underline-offset-4">Guía de tallas</Link>
        </div>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Tallas">
          {sizes.map((v) => {
            const out = v.stock === 0 && !v.preorder;
            return (
              <button key={v.id} disabled={out} onClick={() => { setSize(v.size); setNeedSize(false); }} aria-pressed={size === v.size} aria-label={`Talla ${v.size}${out ? ", agotada" : ""}`} className={`relative h-11 min-w-12 px-3 rounded-full border border-bordo bg-bordo text-sm font-semibold text-white transition-[transform,box-shadow,opacity] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bordo focus-visible:ring-offset-2 ${size === v.size ? "z-10 scale-110 ring-4 ring-bordo/25 ring-offset-2 ring-offset-crema shadow-md" : "enabled:hover:scale-105"} ${out ? "cursor-not-allowed opacity-40 line-through" : ""}`}>
                {v.size}
              </button>
            );
          })}
        </div>
        <p className={`mt-2 min-h-5 text-[0.8rem] ${needSize ? "font-medium text-error" : chosen && chosen.stock > 0 && chosen.stock <= 3 ? "text-alerta" : "text-bordo/60"}`} aria-live="polite">
          {needSize ? "Elige tu talla para continuar." : chosen ? (chosen.stock === 0 && chosen.preorder ? "Pre-orden: te avisamos cuando llegue." : chosen.stock <= 3 ? `¡Últimas ${chosen.stock} unidades!` : "Disponible ✓") : "Toca una talla para ver si hay disponible."}
        </p>

        <div className="mt-3 flex flex-col gap-3">
          <button onClick={addToCart} className="btn btn-primary w-full">Agregar al carrito</button>
          <Link href={`/producto/${product.slug}`} onClick={onClose} className="btn btn-outline w-full">Ver detalle →</Link>
        </div>
        </>}
      </div>
    </div>
  );
}

