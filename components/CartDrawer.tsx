"use client";

import Link from "next/link";
import { useEffect } from "react";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { ProductImage } from "./ProductImage";
import { IconClose, IconMinus, IconPlus, IconTrash } from "./ui";

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { lines, setQty, remove } = useCart();
  return (
    <ul className="divide-y divide-linea">
      {lines.map((l) => {
        const max = l.preorder ? 99 : l.stock;
        return (
          <li key={l.variantId} className="flex gap-2 py-4 sm:gap-4">
            <Link href={`/producto/${l.slug}`} className={`relative shrink-0 overflow-hidden rounded-xl bg-arena ${compact ? "h-20 w-16 sm:h-24 sm:w-[4.75rem]" : "h-24 w-16 sm:h-28 sm:w-[5.5rem]"}`}>
              <ProductImage src={l.image} alt={l.name} sizes="100px" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words font-medium text-bordo">{l.name}</p>
                  <p className="text-[0.8rem] text-beige">{l.color}{!l.setSelection && " · Talla " + l.size}</p>
                </div>
                <button onClick={() => remove(l.variantId)} aria-label={`Quitar ${l.name}`} className="-mr-1 p-1.5 text-beige hover:text-error">
                  <IconTrash width={18} height={18} />
                </button>
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="inline-flex shrink-0 items-center rounded-full border border-linea bg-papel">
                  <button onClick={() => setQty(l.variantId, l.qty - 1)} className="flex h-11 w-10 items-center sm:h-9 sm:w-9 justify-center text-bordo" aria-label="Menos">
                    <IconMinus width={16} height={16} />
                  </button>
                  <span className="w-6 text-center text-sm font-medium" aria-live="polite">{l.qty}</span>
                  <button onClick={() => setQty(l.variantId, Math.min(max, l.qty + 1))} disabled={l.qty >= max} className="flex h-11 w-10 items-center sm:h-9 sm:w-9 justify-center text-bordo disabled:opacity-30" aria-label="Más">
                    <IconPlus width={16} height={16} />
                  </button>
                </div>
                <p className="whitespace-nowrap font-semibold text-bordo">{colones(l.price * l.qty)}</p>
              </div>
              {!l.preorder && l.qty >= l.stock && <p className="mt-1 text-[0.72rem] text-alerta">Máximo disponible</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CartDrawer() {
  const { open, setOpen, lines, subtotal, count } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Tu carrito">
      <div className="fade absolute inset-0 bg-tinta/55" onClick={() => setOpen(false)} />
      <aside className="slide-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-crema shadow-2xl">
        <div className="flex items-center justify-between border-b border-linea px-5 py-4">
          <h2 className="font-display text-[1.6rem] text-bordo">Tu carrito <span className="text-base text-beige">({count})</span></h2>
          <button onClick={() => setOpen(false)} aria-label="Cerrar carrito" className="-mr-2 p-2 text-bordo">
            <IconClose />
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="font-display text-2xl text-bordo">Tu carrito está vacío</p>
            <p className="text-sm text-beige">Descubre piezas hechas para tu vida real.</p>
            <Link href="/tienda" onClick={() => setOpen(false)} className="btn btn-primary">Ver la tienda</Link>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
              <CartLines compact />
            </div>
            <div className="shrink-0 space-y-3 border-t border-linea bg-papel px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-beige">Subtotal</span>
                <span className="text-lg font-semibold text-bordo">{colones(subtotal)}</span>
              </div>
              <p className="text-[0.75rem] text-beige">El envío se calcula en el siguiente paso.</p>
              <Link href="/carrito" onClick={() => setOpen(false)} className="btn btn-primary w-full">Finalizar pedido</Link>
              <button onClick={() => setOpen(false)} className="w-full py-2 text-center text-[0.75rem] font-medium uppercase tracking-[0.16em] text-bordo underline-offset-4 hover:underline">
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

