"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { ALL_SIZES, CATEGORIES, type Product, type Size } from "@/lib/types";
import { GarmentArt } from "./GarmentArt";
import { IconClose, Star } from "./ui";

const STAGE = "#f4efea";

/** Una pieza colgada en el perchero = un producto en un color. */
interface Entry {
  key: string;
  p: Product;
  color: string;
  hex: string;
  front?: string;
  back?: string;
  photo: boolean;
}

/**
 * Piezas del perchero. Si hay fotos reales de prenda sola (rail), se usan solo esas.
 * Si no hay ninguna, se muestran ilustraciones de ejemplo de todo el catálogo.
 */
function buildEntries(products: Product[]): Entry[] {
  const active = products.filter((p) => p.active);
  const real: Entry[] = [];
  for (const p of active) {
    const r = p.rail;
    if (!r) continue;
    const hexOf = (c: string) => p.variants.find((v) => v.color === c)?.colorHex ?? "#4a0f22";
    if (r.byColor) {
      for (const [color, ph] of Object.entries(r.byColor)) {
        if (ph.front || ph.back) real.push({ key: `${p.id}-${color}`, p, color, hex: hexOf(color), front: ph.front, back: ph.back, photo: true });
      }
    } else if (r.front || r.back) {
      const color = p.variants[0]?.color ?? "";
      real.push({ key: p.id, p, color, hex: hexOf(color), front: r.front, back: r.back, photo: true });
    }
  }
  if (real.length) return real;
  return active.map((p) => ({ key: p.id, p, color: p.variants[0]?.color ?? "", hex: p.variants[0]?.colorHex ?? "#4a0f22", photo: false }));
}

/** Gancho dibujado sobre el que cuelga una foto de prenda sola. */
function Hanger() {
  return (
    <svg viewBox="0 0 200 72" className="pointer-events-none absolute left-[13%] top-0 w-[74%]" aria-hidden>
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a86d58" />
          <stop offset=".5" stopColor="#f3d3c0" />
          <stop offset="1" stopColor="#b97e69" />
        </linearGradient>
      </defs>
      <g stroke="url(#hg)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M100 34 V20 C100 5 117 5 117 18" />
        <path d="M100 34 L28 64 Q22 67 30 68 H170 Q178 67 172 64 Z" />
      </g>
    </svg>
  );
}

function Piece({ e, side, tall }: { e: Entry; side: "front" | "back"; tall: string }) {
  const src = side === "back" ? e.back ?? e.front : e.front;
  if (e.photo && src) {
    return (
      <div className="relative mx-auto w-fit max-w-full pt-[19%]">
        <Hanger />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={e.p.name} draggable={false} className="relative mx-auto block h-auto w-auto max-w-full mix-blend-multiply" style={{ maxHeight: tall, filter: "drop-shadow(0 14px 14px rgba(57,0,15,.18))" }} />
      </div>
    );
  }
  return <GarmentArt category={e.p.category} color={e.hex} side={side} bg={STAGE} className="mx-auto h-auto w-full" />;
}

export function ClothingRail({ products }: { products: Product[] }) {
  const { add } = useCart();
  const entries = useMemo(() => buildEntries(products), [products]);
  const [selKey, setSelKey] = useState<string | null>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const [dropKey, setDropKey] = useState(0);
  const [panel, setPanel] = useState(false);
  const [size, setSize] = useState<Size | null>(null);
  const [needSize, setNeedSize] = useState(false);

  const sel = entries.find((e) => e.key === selKey) ?? entries[0];

  // Arrastre horizontal del perchero
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const onDown = (e: React.PointerEvent) => {
    const el = scroller.current;
    if (el) drag.current = { down: true, x: e.clientX, left: el.scrollLeft, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const el = scroller.current;
    if (!el || !drag.current.down) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 5) drag.current.moved = true;
    el.scrollLeft = drag.current.left - dx;
  };
  const onUp = () => (drag.current.down = false);

  const pick = (e: Entry) => {
    if (drag.current.moved) return;
    setSelKey(e.key);
    setSide("front");
    setSize(null);
    setNeedSize(false);
    setDropKey((k) => k + 1);
  };

  // Centra la pieza elegida al terminar la animación de ancho (solo horizontal; no mueve la página)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const sc = scroller.current;
      const el = sc?.querySelector<HTMLElement>(`[data-key="${CSS.escape(selKey ?? "")}"]`);
      if (sc && el) sc.scrollTo({ left: el.offsetLeft - (sc.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
    }, 740);
    return () => clearTimeout(t);
  }, [selKey]);

  useEffect(() => {
    if (!panel) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setPanel(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [panel]);

  if (!sel) return null;

  const hasBack = !!sel.back || !sel.photo;
  const siblings = entries.filter((e) => e.p.id === sel.p.id);
  const variants = sel.p.variants.filter((v) => v.color === sel.color);
  const sizes = ALL_SIZES.map((s) => variants.find((v) => v.size === s)).filter(Boolean) as typeof variants;
  const chosen = variants.find((v) => v.size === size);

  const unselW = "clamp(96px, 13vw, 170px)";
  const selW = "clamp(230px, 36vw, 470px)";

  const addToCart = () => {
    if (!chosen) return setNeedSize(true);
    add(sel.p, chosen, 1);
    setPanel(false);
  };

  return (
    <div style={{ background: STAGE }} className="text-bordo">
      <div className="mx-auto max-w-[1500px] px-4 pb-10 pt-20 md:px-12 md:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro-oscuro">Nuestro perchero</p>
            <h2 className="mt-3 text-[clamp(2.2rem,6vw,5rem)] font-light uppercase leading-none tracking-tight">
              La <span className="font-display text-metal font-semibold normal-case">colección</span>
            </h2>
          </div>
          <Link href="/tienda" className="border-b border-oro-oscuro pb-1 text-[0.72rem] uppercase tracking-[0.3em] text-bordo">Ver toda la tienda →</Link>
        </div>

        {/* PERCHERO */}
        <div className="relative mt-14">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[2px] z-10 h-[9px] rounded-full shadow-[0_6px_14px_-6px_rgba(57,0,15,.45)]" style={{ background: "linear-gradient(180deg,#f3d3c0 0%,#c48b76 45%,#8f5245 100%)" }} />
          <div
            ref={scroller}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={onUp}
            className="no-scrollbar relative flex cursor-grab touch-pan-x select-none overflow-x-auto pt-3 active:cursor-grabbing"
            aria-label="Perchero de prendas. Arrastra para deslizar."
          >
            <div className="mx-auto flex items-start">
              {entries.map((e) => {
                const active = sel.key === e.key;
                return (
                  <button
                    key={e.key}
                    data-key={e.key}
                    onClick={() => pick(e)}
                    aria-pressed={active}
                    aria-label={`${e.p.name} ${e.color}, ${colones(e.p.price)}`}
                    style={{ width: active ? selW : unselW }}
                    className={`sway-hover relative shrink-0 px-1.5 pb-2 text-center transition-[width,opacity,filter] duration-700 ease-out ${active ? "" : "opacity-55 blur-[1.5px] hover:opacity-95 hover:blur-0"}`}
                  >
                    <div key={active ? dropKey : "idle"} className={`sway-target ${active ? (side === "back" ? "flip-in" : "drop-in") : ""}`}>
                      <div className="relative mx-auto w-fit max-w-full">
                        <Piece e={e} side={active ? side : "front"} tall={active ? "min(66vh, 640px)" : "clamp(140px, 24vh, 250px)"} />
                        {active && e.photo && (
                          <>
                            <div className="swing absolute left-[78%] top-[2%] hidden flex-col items-center sm:flex" aria-hidden>
                              <span className="h-7 w-px bg-bordo/40" />
                              <span className="flex w-[64px] flex-col items-center rounded-md bg-[#2b0610] px-2 pb-2.5 pt-2.5 shadow-lg">
                                <span className="mb-1 h-1.5 w-1.5 rounded-full bg-[#f4efea]" />
                                <Star size={18} />
                                <span className="mt-1 text-[0.45rem] uppercase tracking-[0.2em] text-oro-claro">AMOLÍ</span>
                              </span>
                            </div>
                            <div className="swing absolute left-[90%] top-[5%] hidden flex-col items-center sm:flex" style={{ animationDelay: "-1.6s" }} aria-hidden>
                              <span className="h-5 w-px bg-bordo/40" />
                              <span className="flex w-[66px] flex-col items-center rounded-md bg-[#e1cdb8] px-2 pb-2.5 pt-2.5 shadow-lg">
                                <span className="mb-1 h-1.5 w-1.5 rounded-full bg-[#f4efea]" />
                                <span className="text-[0.58rem] font-bold text-bordo">{colones(e.p.price)}</span>
                                <span className="mt-0.5 text-[0.45rem] uppercase tracking-[0.12em] text-bordo/70">XS – XL</span>
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Datos de la pieza elegida */}
        <div className="mx-auto mt-6 max-w-xl text-center">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.35em] text-oro-oscuro">{CATEGORIES.find((c) => c.id === sel.p.category)?.singular} · {sel.color}</p>
          <h3 className="mt-2 text-[clamp(1.1rem,2.4vw,1.6rem)] font-semibold uppercase tracking-[0.12em]">{sel.p.name}</h3>
          <p className="mt-1 text-sm text-bordo/70">{sel.p.tagline} · <strong className="text-bordo">{colones(sel.p.price)}</strong></p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasBack && (
              <div className="inline-flex rounded-full border border-bordo/25 bg-white/60 p-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em]" role="group" aria-label="Vista">
                {(["front", "back"] as const).map((s) => (
                  <button key={s} onClick={() => { setSide(s); setDropKey((k) => k + 1); }} aria-pressed={side === s} className={`rounded-full px-5 py-2 transition ${side === s ? "bg-bordo text-white" : "text-bordo/70"}`}>
                    {s === "front" ? "Frente" : "Espalda"}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setPanel(true)} className="border-b border-bordo pb-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.22em] transition hover:text-oro-oscuro">Ver disponibilidad ↗</button>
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

      {/* Disponibilidad */}
      {panel && (
        <div className="fixed inset-0 z-[65] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={`Disponibilidad de ${sel.p.name}`}>
          <div className="fade absolute inset-0 bg-tinta/55" onClick={() => setPanel(false)} />
          <div className="fade relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-crema p-6 text-bordo md:max-w-md md:rounded-3xl md:p-8">
            <button onClick={() => setPanel(false)} aria-label="Cerrar" className="absolute right-4 top-4 p-2"><IconClose /></button>
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.3em] text-oro-oscuro">{CATEGORIES.find((c) => c.id === sel.p.category)?.singular}</p>
            <h4 className="mt-2 text-2xl font-semibold uppercase tracking-[0.1em]">{sel.p.name}</h4>
            <p className="mt-1 text-xl font-semibold">{colones(sel.p.price)}</p>

            <p className="mt-6 text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Color <span className="font-normal normal-case tracking-normal text-bordo/60">· {sel.color}</span></p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {Array.from(new Map(sel.p.variants.map((v) => [v.color, v.colorHex])).entries()).map(([name, hex]) => {
                const target = siblings.find((s) => s.color === name);
                return (
                  <button key={name} disabled={!target} onClick={() => target && pick(target)} aria-label={name} aria-pressed={sel.color === name} title={target ? name : `${name} (próximamente en el perchero)`} className={`h-10 w-10 rounded-full border-2 p-[3px] transition ${sel.color === name ? "border-bordo" : "border-transparent hover:border-bordo/30"} disabled:opacity-40`}>
                    <span className="block h-full w-full rounded-full ring-1 ring-bordo/15" style={{ background: hex }} />
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Talla</p>
              <Link href="/guia-de-tallas" className="text-[0.72rem] text-oro-oscuro underline underline-offset-4">Guía de tallas</Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Tallas">
              {sizes.map((v) => {
                const out = v.stock === 0 && !v.preorder;
                return (
                  <button key={v.id} disabled={out} onClick={() => { setSize(v.size); setNeedSize(false); }} aria-pressed={size === v.size} aria-label={`Talla ${v.size}${out ? ", agotada" : ""}`} className={`h-11 min-w-12 rounded-full border px-3 text-sm font-semibold transition ${size === v.size ? "border-bordo bg-bordo text-white" : out ? "cursor-not-allowed border-bordo/10 text-bordo/30 line-through" : "border-bordo/25 bg-white/60 hover:border-bordo"}`}>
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
              <Link href={`/producto/${sel.p.slug}`} onClick={() => setPanel(false)} className="btn btn-outline w-full">Ver detalle →</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
