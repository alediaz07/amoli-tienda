"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import { CATEGORIES, type Product } from "@/lib/types";
import { AvailabilityPanel } from "./AvailabilityPanel";
import { ProductImage } from "./ProductImage";
import { IconChevron, Star } from "./ui";

const STAGE = "#f4efea";

/**
 * Showcase de producto (estilo «Products showcase»): una pieza a la vez con la modelo recortada,
 * nombre grande y «Comprar ahora»; la anterior y la siguiente asoman por los lados.
 * Usa `product.model` (recorte sin fondo). Si no existe, usa la primera foto del producto dentro de un arco.
 */
export function ProductShowcase({ products }: { products: Product[] }) {
  const list = useMemo(() => {
    const act = products.filter((p) => p.active);
    const withModel = act.filter((p) => p.model?.front);
    return withModel.length ? withModel : act;
  }, [products]);

  const [i, setI] = useState(0);
  const [side, setSide] = useState<"front" | "back">("front");
  const [panel, setPanel] = useState(false);
  const n = list.length;
  const idx = n ? Math.min(i, n - 1) : 0;
  const cur = list[idx];

  // Deslizar con el dedo o el mouse
  const down = useRef<{ x: number; moved: boolean } | null>(null);
  const go = (to: number) => {
    if (!n) return;
    setI((to + n) % n);
    setSide("front");
  };
  const onDown = (e: React.PointerEvent) => { down.current = { x: e.clientX, moved: false }; };
  const onMove = (e: React.PointerEvent) => {
    if (down.current && Math.abs(e.clientX - down.current.x) > 8) down.current.moved = true;
  };
  const onUp = (e: React.PointerEvent) => {
    const d = down.current; down.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 55) go(idx + (dx < 0 ? 1 : -1));
  };

  if (!cur) return null;
  const hasBack = !!cur.model?.back;
  const catLabel = CATEGORIES.find((c) => c.id === cur.category)?.singular;
  const colors = Array.from(new Map(cur.variants.map((v) => [v.color, v.colorHex])).entries());
  const pad = (v: number) => String(v).padStart(2, "0");

  return (
    <div style={{ background: STAGE }} className="text-bordo" id="showcase">
      <div
        className="relative mx-auto grid max-w-[1500px] items-center gap-4 px-4 pb-10 pt-16 md:min-h-[min(100svh,860px)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-6 md:px-12 md:pb-14 md:pt-24"
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowLeft") go(idx - 1); }}
      >
        {/* Texto */}
        <div className="order-2 md:order-1">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro-oscuro">La colección</p>
          <div className="mt-5 flex items-center gap-4 text-[0.72rem] font-semibold tracking-[0.2em]">
            <span>{pad(idx + 1)}</span>
            <span className="relative h-px w-24 bg-bordo/20" aria-hidden>
              <span className="bg-metal absolute inset-y-[-1px] left-0 h-[3px] rounded-full transition-all duration-700" style={{ width: `${((idx + 1) / n) * 100}%` }} />
            </span>
            <span className="text-bordo/50">{pad(n)}</span>
          </div>

          <div key={`${cur.id}-${side}`} className="rise mt-6">
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.35em] text-bordo/60">{catLabel}</p>
            <h2 className="mt-2 text-[clamp(2.4rem,6.4vw,5.6rem)] font-light uppercase leading-[0.92] tracking-[-0.01em]">{cur.name}</h2>
            <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed text-bordo/70">{cur.tagline}</p>
            <p className="mt-4 text-2xl font-semibold">
              {colones(cur.price)}
              {cur.compareAt && <span className="ml-3 text-base font-normal text-bordo/50 line-through">{colones(cur.compareAt)}</span>}
            </p>
            <div className="mt-4 flex items-center gap-2" aria-label="Colores">
              {colors.map(([name, hex]) => <span key={name} title={name} className="h-5 w-5 rounded-full ring-1 ring-bordo/20" style={{ background: hex }} />)}
              <span className="ml-1 text-[0.7rem] uppercase tracking-[0.18em] text-bordo/60">{colors.length} {colors.length === 1 ? "color" : "colores"} · XS–XL</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={() => setPanel(true)} className="btn btn-primary">Comprar ahora →</button>
            <Link href={`/producto/${cur.slug}`} className="btn btn-outline">Ver detalle</Link>
            {hasBack && (
              <div className="inline-flex rounded-full border border-bordo/25 bg-white/60 p-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em]" role="group" aria-label="Vista">
                {(["front", "back"] as const).map((s) => (
                  <button key={s} onClick={() => setSide(s)} aria-pressed={side === s} className={`rounded-full px-4 py-2 transition ${side === s ? "bg-bordo text-white" : "text-bordo/70"}`}>
                    {s === "front" ? "Frente" : "Espalda"}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 flex items-center gap-3">
            <button onClick={() => go(idx - 1)} aria-label="Anterior" className="flex h-12 w-12 items-center justify-center rounded-full border border-bordo/25 transition hover:bg-bordo hover:text-white"><IconChevron className="rotate-180" /></button>
            <button onClick={() => go(idx + 1)} aria-label="Siguiente" className="flex h-12 w-12 items-center justify-center rounded-full border border-bordo/25 transition hover:bg-bordo hover:text-white"><IconChevron /></button>
            <Link href="/tienda" className="ml-3 border-b border-oro-oscuro pb-1 text-[0.72rem] uppercase tracking-[0.3em]">Ver toda la tienda →</Link>
          </div>
        </div>

        {/* Escenario con modelos */}
        <div
          className="relative order-1 h-[min(74svh,640px)] cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing md:order-2 md:h-[min(82svh,780px)]"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (down.current = null)}
          aria-roledescription="carrusel"
          aria-label="Piezas de la colección. Desliza para cambiar."
        >
          <div className="absolute inset-y-0 left-0 flex w-full" style={{ transform: `translateX(calc(${-idx * 66}% + 17%))`, transition: "transform 800ms cubic-bezier(.22,.7,.2,1)" }}>
            {list.map((p, k) => {
              const active = k === idx;
              const src = p.model ? (active && side === "back" && p.model.back ? p.model.back : p.model.front) : undefined;
              return (
                <button
                  key={p.id}
                  onClick={() => { if (down.current?.moved) return; if (!active) go(k); }}
                  tabIndex={active ? -1 : 0}
                  aria-label={active ? p.name : `Ver ${p.name}`}
                  className={`relative h-full w-[66%] shrink-0 transition-[opacity,filter,transform] duration-700 ${active ? "scale-100" : "scale-[0.86] opacity-45 blur-[1.5px] hover:opacity-80"}`}
                  style={{ transformOrigin: "50% 100%" }}
                >
                  {/* Arco de fondo */}
                  <span aria-hidden className="absolute bottom-0 left-1/2 h-[84%] w-[78%] -translate-x-1/2 overflow-hidden rounded-t-[999px]" style={{ background: "linear-gradient(180deg,#ead9cf 0%,#f0e4db 55%,#f4efea 100%)" }}>
                    <span className="pattern-stars absolute inset-0 opacity-[0.10]" style={{ filter: "invert(.35) sepia(1) hue-rotate(-20deg)" }} />
                  </span>
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt={p.name} draggable={false} className={`absolute bottom-0 left-1/2 h-[96%] w-auto max-w-[96%] -translate-x-1/2 object-contain ${active ? "flip-in" : ""}`} style={{ filter: "drop-shadow(0 22px 24px rgba(57,0,15,.18))" }} />
                  ) : (
                    <span className="absolute bottom-0 left-1/2 block h-[84%] w-[78%] -translate-x-1/2 overflow-hidden rounded-t-[999px]">
                      <ProductImage src={p.images[0]} alt={p.name} sizes="(max-width:768px) 70vw, 40vw" />
                    </span>
                  )}
                  <Star size={22} className="absolute left-[16%] top-[12%] twinkle" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cinta */}
      <div className="overflow-hidden bg-bordo py-3.5 text-oro-claro" aria-hidden>
        <div className="flex w-max animate-[marquee_26s_linear_infinite] gap-10 whitespace-nowrap text-[0.7rem] font-medium uppercase tracking-[0.35em]">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10">
              {["Nueva colección", "Envío gratis desde ₡35 000", "Cambio de talla gratis", "Hecho en Costa Rica", "Made to empower"].map((t) => (
                <span key={t} className="flex items-center gap-10">{t} <Star size={14} /></span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {panel && <AvailabilityPanel product={cur} onClose={() => setPanel(false)} />}
    </div>
  );
}
