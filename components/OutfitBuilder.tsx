"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import { OUTFIT_BASE, OUTFIT_RATIO, OUTFIT_SLOTS, type OutfitOption, type SlotId } from "@/lib/outfit";
import { useCart } from "@/lib/state/cart";
import { ALL_SIZES, type Product, type Size } from "@/lib/types";
import { Star } from "./ui";

/** Vuelta completa de la modelo (5 fotos IA + 3 reflejadas) para el Enterizo Aura. */
const SPIN: { n: string; flip?: boolean; label: string }[] = [
  { n: "front", label: "Frente" }, { n: "tq-front", label: "Tres cuartos" }, { n: "profile", label: "Perfil" },
  { n: "tq-back", label: "Espalda 3/4" }, { n: "back", label: "Espalda" },
  { n: "tq-back", flip: true, label: "Espalda 3/4" }, { n: "profile", flip: true, label: "Perfil" }, { n: "tq-front", flip: true, label: "Tres cuartos" },
];
const SPIN_COLORS = ["Berry", "Grape", "Negro", "Blanco"];
const spinSrc = (n: string, color: string) => `/brand/spin/${n}${color === "Berry" ? "" : "-" + color.toLowerCase()}.webp`;
const SPIN_PRODUCT = "p3";

const STAGE = "#f4efea";
type Pick = { option: string; color: string } | null;

/**
 * Armador de outfits: una modelo a la que se le eligen prendas por categoría
 * (gorra, mangas, arriba, abajo) y se ven combinadas al instante.
 */
export function OutfitBuilder({ products }: { products: Product[] }) {
  const { add } = useCart();
  const slots = useMemo(
    () =>
      OUTFIT_SLOTS.map((s) => ({
        ...s,
        options: s.options.filter((o) => o.layer && products.some((p) => p.id === o.productId && p.active)),
      })),
    [products],
  );

  const [picks, setPicks] = useState<Record<SlotId, Pick>>({
    cap: null,
    sleeves: null,
    top: { option: "estela", color: "Berry" },
    bottom: { option: "capri", color: "Berry" },
  });
  const [size, setSize] = useState<Size | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"360" | "foto">("foto");
  const [spinColor, setSpinColor] = useState("Berry");
  const [spinI, setSpinI] = useState(0);
  const [spinPlay, setSpinPlay] = useState(true);
  const drag = useRef<{ x: number; acc: number } | null>(null);
  const hold = useRef(0);

  useEffect(() => {
    if (view !== "360" || !spinPlay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!drag.current && performance.now() > hold.current) setSpinI((i) => (i + 1) % SPIN.length); }, 1150);
    return () => clearInterval(t);
  }, [view, spinPlay]);
  useEffect(() => {
    if (view === "360") SPIN_COLORS.forEach((c) => SPIN.forEach((f) => { const im = new Image(); im.src = spinSrc(f.n, c); }));
  }, [view]);

  // Precarga todas las capas para que el cambio sea instantáneo
  useEffect(() => {
    slots.forEach((s) => s.options.forEach((o) => o.colors.forEach((c) => { if (!o.layer) return; const i = new Image(); i.src = o.layer(c); })));
  }, [slots]);

  // La prenda anterior se mantiene debajo mientras aparece la nueva (sin parpadeo de piel)
  const [prev, setPrev] = useState<Partial<Record<SlotId, string>>>({});
  const srcOf = (slot: SlotId, p: Pick) => {
    const o = p && slots.find((s) => s.id === slot)?.options.find((x) => x.id === p.option);
    return o && p && o.layer ? o.layer(p.color) : undefined;
  };
  const remember = (slot: SlotId) => {
    const old = srcOf(slot, picks[slot]);
    if (!old) return;
    setPrev((x) => ({ ...x, [slot]: old }));
    setTimeout(() => setPrev((x) => ({ ...x, [slot]: undefined })), 520);
  };

  const productOf = (o: OutfitOption) => products.find((p) => p.id === o.productId)!;

  const choose = (slot: SlotId, o: OutfitOption | null) => {
    setView("foto");
    remember(slot);
    setError(null);
    setPicks((prev) => {
      if (!o) return { ...prev, [slot]: null };
      const keep = prev[slot]?.color;
      return { ...prev, [slot]: { option: o.id, color: keep && o.colors.includes(keep) ? keep : o.colors[0] } };
    });
  };
  const setColor = (slot: SlotId, color: string) => {
    remember(slot);
    setError(null);
    setPicks((prev) => (prev[slot] ? { ...prev, [slot]: { ...prev[slot]!, color } } : prev));
  };

  // Piezas elegidas con su producto
  const pieces = slots
    .map((s) => {
      const p = picks[s.id];
      const o = p && s.options.find((x) => x.id === p.option);
      return o && p ? { slot: s, option: o, color: p.color, product: productOf(o) } : null;
    })
    .filter(Boolean) as { slot: (typeof slots)[number]; option: OutfitOption; color: string; product: Product }[];

  const spinProduct = products.find((p) => p.id === SPIN_PRODUCT);
  const spinPiece = spinProduct
    ? [{ slot: { id: "top", label: "Enterizo" } as unknown as (typeof slots)[number], option: null as unknown as OutfitOption, color: spinColor, product: spinProduct }]
    : [];
  const shown = view === "360" ? spinPiece : pieces;

  const total = shown.reduce((s, x) => s + x.product.price, 0);

  const addOutfit = () => {
    if (!size) return setError("Elige tu talla para agregar el outfit.");
    const missing: string[] = [];
    const toAdd = shown.map((x) => {
      const v = x.product.variants.find((v) => v.color === x.color && v.size === size);
      if (!v || (v.stock === 0 && !v.preorder)) missing.push(`${x.product.name} (${x.color})`);
      return { x, v };
    });
    if (missing.length) return setError(`No hay talla ${size} disponible en: ${missing.join(", ")}.`);
    setError(null);
    toAdd.forEach(({ x, v }) => add(x.product, v!, 1));
  };

  return (
    <div style={{ background: STAGE }} className="text-bordo" id="armador">
      <div className="mx-auto max-w-[1500px] px-4 pb-14 pt-20 md:px-12 md:pt-28">
        <div className="text-center">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro-oscuro">Arma tu outfit</p>
          <h2 className="mt-3 text-[clamp(2.2rem,6vw,5rem)] font-light uppercase leading-none tracking-tight">
            Combina <span className="font-display text-metal font-semibold normal-case">a tu manera</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm text-bordo/70">Elige cada prenda y su color. Mira cómo te queda y llévate el outfit completo en un solo paso.</p>
        </div>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,3.4fr)_minmax(0,4.4fr)_minmax(0,3.2fr)] lg:gap-10">
          {/* Selectores */}
          <div className="order-2 space-y-6 lg:order-1">
            {view === "360" && spinProduct && (
              <fieldset>
                <legend className="mb-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.2em]">Enterizo Aura</legend>
                <div className="flex items-center gap-2" role="group" aria-label="Color del enterizo">
                  {SPIN_COLORS.map((c) => {
                    const hex = spinProduct.variants.find((v) => v.color === c)?.colorHex ?? "#ccc";
                    return (
                      <button key={c} type="button" onClick={() => setSpinColor(c)} aria-pressed={spinColor === c} aria-label={c} title={c} className={`h-9 w-9 rounded-full border-2 p-[3px] transition ${spinColor === c ? "border-bordo" : "border-transparent hover:border-bordo/30"}`}>
                        <span className="block h-full w-full rounded-full ring-1 ring-bordo/15" style={{ background: hex }} />
                      </button>
                    );
                  })}
                  <span className="ml-1 text-xs text-bordo/60">{spinColor}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-[0.66rem] font-semibold uppercase tracking-[0.16em]">
                  {([["Frente", 0], ["Perfil", 2], ["Espalda", 4]] as const).map(([l, i]) => (
                    <button key={l} type="button" onClick={() => { setSpinI(i); setSpinPlay(false); }} className="rounded-full border border-bordo/25 bg-white/60 px-4 py-2 hover:border-bordo">{l}</button>
                  ))}
                  <button type="button" onClick={() => setSpinPlay((p) => !p)} aria-pressed={spinPlay} className={`rounded-full border px-4 py-2 ${spinPlay ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60"}`}>{spinPlay ? "Pasarela ▶" : "Pasarela ❚❚"}</button>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-bordo/60">Es una sola pieza (top y short integrados). Para combinar prendas, vuelve a «Armar outfit».</p>
              </fieldset>
            )}
            {view === "foto" && slots.map((s) => {
              const cur = picks[s.id];
              const curOpt = cur && s.options.find((o) => o.id === cur.option);
              return (
                <fieldset key={s.id}>
                  <legend className="mb-2.5 flex w-full items-center justify-between text-[0.7rem] font-semibold uppercase tracking-[0.2em]">
                    {s.label}
                    {!s.required && <span className="font-normal normal-case tracking-normal text-bordo/50">opcional</span>}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {!s.required && (
                      <button type="button" onClick={() => choose(s.id, null)} aria-pressed={!cur} className={`rounded-full border px-4 py-2.5 text-sm transition ${!cur ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60 hover:border-bordo"}`}>
                        Ninguna
                      </button>
                    )}
                    {s.options.map((o) => (
                      <button key={o.id} type="button" onClick={() => choose(s.id, o)} aria-pressed={cur?.option === o.id} className={`rounded-full border px-4 py-2.5 text-sm transition ${cur?.option === o.id ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60 hover:border-bordo"}`}>
                        {o.label}
                        <span className={`ml-2 text-xs ${cur?.option === o.id ? "text-white/70" : "text-bordo/55"}`}>{colones(productOf(o).price)}</span>
                      </button>
                    ))}
                    {s.options.length === 0 && (
                      <span className="rounded-full border border-dashed border-bordo/30 px-4 py-2.5 text-sm text-bordo/50">Próximamente</span>
                    )}
                  </div>
                  {curOpt && cur && (
                    <div className="mt-3 flex items-center gap-2" role="group" aria-label={`Color de ${curOpt.label}`}>
                      {curOpt.colors.map((c) => {
                        const hex = productOf(curOpt).variants.find((v) => v.color === c)?.colorHex ?? "#ccc";
                        return (
                          <button key={c} type="button" onClick={() => setColor(s.id, c)} aria-pressed={cur.color === c} aria-label={c} title={c} className={`h-9 w-9 rounded-full border-2 p-[3px] transition ${cur.color === c ? "border-bordo" : "border-transparent hover:border-bordo/30"}`}>
                            <span className="block h-full w-full rounded-full ring-1 ring-bordo/15" style={{ background: hex }} />
                          </button>
                        );
                      })}
                      <span className="ml-1 text-xs text-bordo/60">{cur.color}</span>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>

          {/* Modelo */}
          <div className="order-1 flex flex-col items-center gap-3 lg:order-2">
            <div className="inline-flex rounded-full border border-bordo/25 bg-white/60 p-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em]" role="group" aria-label="Tipo de vista">
              {([["foto", "Armar outfit"], ["360", "Modelo 360°"]] as const).map(([v, label]) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={`rounded-full px-4 py-2 transition ${view === v ? "bg-bordo text-white" : "text-bordo/70"}`}>{label}</button>
              ))}
            </div>
            <div className="relative h-[min(72svh,720px)]" style={{ aspectRatio: view === "360" ? "0.8" : String(OUTFIT_RATIO) }}>
              <span aria-hidden className="absolute bottom-0 left-1/2 h-[88%] w-[118%] -translate-x-1/2 overflow-hidden rounded-t-[999px]" style={{ background: "linear-gradient(180deg,#ead9cf 0%,#f0e4db 55%,#f4efea 100%)" }}>
                <span className="pattern-stars absolute inset-0 opacity-[0.10]" style={{ filter: "invert(.35) sepia(1) hue-rotate(-20deg)" }} />
              </span>
              {view === "360" ? (
                <div
                  className="absolute inset-0 cursor-grab touch-pan-y select-none overflow-hidden rounded-[1.5rem] bg-[#cfcfd1] active:cursor-grabbing"
                  onPointerDown={(e) => { drag.current = { x: e.clientX, acc: 0 }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
                  onPointerMove={(e) => {
                    const d = drag.current; if (!d) return;
                    d.acc += e.clientX - d.x; d.x = e.clientX;
                    if (Math.abs(d.acc) > 48) { setSpinI((i) => (i + (d.acc < 0 ? 1 : -1) + SPIN.length) % SPIN.length); d.acc = 0; }
                  }}
                  onPointerUp={() => { drag.current = null; hold.current = performance.now() + 2500; }}
                  onPointerCancel={() => { drag.current = null; }}
                  onKeyDown={(e) => { if (e.key === "ArrowRight") setSpinI((i) => (i + 1) % SPIN.length); if (e.key === "ArrowLeft") setSpinI((i) => (i + SPIN.length - 1) % SPIN.length); }}
                  tabIndex={0}
                  role="img"
                  aria-label={`Enterizo Aura ${spinColor}, vista ${SPIN[spinI].label.toLowerCase()}. Arrastra para girar.`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img key={`${spinColor}-${spinI}`} src={spinSrc(SPIN[spinI].n, spinColor)} alt="" draggable={false} className="fade absolute inset-0 h-full w-full object-cover" style={{ transform: SPIN[spinI].flip ? "scaleX(-1)" : undefined, animationDuration: "0.3s" }} />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-bordo/55 to-transparent px-4 pb-3 pt-10 text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-white">{SPIN[spinI].label} · arrastra para girar</div>
                </div>
              ) : (
                <div className="absolute inset-0" style={{ perspective: "1100px" }}>
                  <span aria-hidden className="absolute bottom-[1%] left-1/2 h-[4%] w-[70%] -translate-x-1/2 rounded-[50%] bg-bordo/20 blur-md" />
                  <div className="runway absolute inset-0">
                  {/* eslint-disable @next/next/no-img-element */}
                  <img src={OUTFIT_BASE} alt="Modelo AMOLÍ" draggable={false} className="absolute inset-0 h-full w-full select-none object-contain" style={{ filter: "drop-shadow(0 22px 24px rgba(57,0,15,.16))" }} />
                  {slots.map((s) => {
                    const p = picks[s.id];
                    const old = prev[s.id];
                    const o = p && s.options.find((x) => x.id === p.option);
                    if (!o || !p || !o.layer) return old ? <img key={old} src={old} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain opacity-0 transition-opacity duration-500" style={{ zIndex: 10 + s.z }} /> : null;
                    const src = o.layer(p.color);
                    return (
                      <span key={src} className="contents">
                        {old && old !== src && <img src={old} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain" style={{ zIndex: 9 + s.z }} />}
                        <img src={src} alt={`${o.label} ${p.color}`} draggable={false} className="fade pointer-events-none absolute inset-0 h-full w-full select-none object-contain" style={{ zIndex: 10 + s.z }} />
                      </span>
                    );
                  })}
                  {/* eslint-enable @next/next/no-img-element */}
                  </div>
                </div>
              )}
              <Star size={22} className="twinkle absolute -left-[8%] top-[10%]" />
            </div>
            <p className="max-w-xs text-center text-[0.72rem] leading-relaxed text-bordo/55">{view === "360" ? "Modelo realista que gira, generada con IA como demostración. Por ahora solo el Enterizo Aura gira; las combinaciones se arman en «Armar outfit»." : "Elige cada prenda. Para ver una prenda desde todos los ángulos, usa «Modelo 360°»."}</p>
          </div>

          {/* Resumen */}
          <aside className="order-3 rounded-3xl border border-bordo/10 bg-white/60 p-6 lg:sticky lg:top-28">
            <h3 className="text-[0.75rem] font-semibold uppercase tracking-[0.2em]">Tu outfit</h3>
            <ul className="mt-4 divide-y divide-bordo/10 text-sm">
              {shown.map((x) => (
                <li key={x.slot.id} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block font-medium">{x.product.name}</span>
                    <span className="text-xs text-bordo/60">{x.slot.label} · {x.color}</span>
                  </span>
                  <span className="font-semibold">{colones(x.product.price)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t border-bordo/15 pt-4">
              <span className="text-sm text-bordo/70">Total</span>
              <span className="text-2xl font-semibold">{colones(total)}</span>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Talla</p>
              <Link href="/guia-de-tallas" className="text-[0.72rem] text-oro-oscuro underline underline-offset-4">Guía de tallas</Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Talla del outfit">
              {ALL_SIZES.filter((s) => ["XS", "S", "M", "L", "XL"].includes(s)).map((s) => (
                <button key={s} type="button" onClick={() => { setSize(s); setError(null); }} aria-pressed={size === s} className={`h-11 min-w-12 rounded-full border px-3 text-sm font-semibold transition ${size === s ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/70 hover:border-bordo"}`}>
                  {s}
                </button>
              ))}
            </div>
            <p className={`mt-2 min-h-5 text-[0.8rem] ${error ? "font-medium text-error" : "text-bordo/60"}`} aria-live="polite">{error ?? (size ? "Misma talla para todas las prendas." : "")}</p>
            <button type="button" onClick={addOutfit} className="btn btn-primary mt-2 w-full">Agregar {view === "360" ? "enterizo" : `outfit (${pieces.length} ${pieces.length === 1 ? "pieza" : "piezas"})`}</button>
            <Link href="/tienda" className="mt-4 block text-center text-[0.72rem] uppercase tracking-[0.25em] text-bordo/70 underline-offset-4 hover:underline">Ver toda la tienda →</Link>
          </aside>
        </div>
      </div>

      {/* Cinta */}
      <div className="overflow-hidden bg-bordo py-3.5 text-oro-claro" aria-hidden>
        <div className="flex w-max animate-[marquee_26s_linear_infinite] gap-10 whitespace-nowrap text-[0.7rem] font-medium uppercase tracking-[0.35em]">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10">
              {["Arma tu outfit", "Envío gratis desde ₡35 000", "Cambio de talla gratis", "Hecho en Costa Rica", "Made to empower"].map((t) => (
                <span key={t} className="flex items-center gap-10">{t} <Star size={14} /></span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
