"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import type { Product } from "@/lib/types";
import { AvailabilityPanel } from "./AvailabilityPanel";
import { IconChevron, Star } from "./ui";

const STAGE = "#f4efea";

/** Vuelta completa: 5 fotos reales (IA) + las 3 del otro lado reflejadas. */
const FRAMES: { src: string; flip?: boolean; label: string }[] = [
  { src: "/brand/spin/front.webp", label: "Frente" },
  { src: "/brand/spin/tq-front.webp", label: "Tres cuartos" },
  { src: "/brand/spin/profile.webp", label: "Perfil" },
  { src: "/brand/spin/tq-back.webp", label: "Tres cuartos espalda" },
  { src: "/brand/spin/back.webp", label: "Espalda" },
  { src: "/brand/spin/tq-back.webp", flip: true, label: "Tres cuartos espalda" },
  { src: "/brand/spin/profile.webp", flip: true, label: "Perfil" },
  { src: "/brand/spin/tq-front.webp", flip: true, label: "Tres cuartos" },
];
const VIEWS = [
  { label: "Frente", i: 0 },
  { label: "Perfil", i: 2 },
  { label: "Espalda", i: 4 },
];

/**
 * «Pasarela»: la modelo gira al arrastrar (o sola). Imágenes de demostración generadas con IA
 * a partir de la hoja de producto del Enterizo Siren; se reemplazan por las fotos reales de la sesión.
 */
export function SpinLook({ product }: { product: Product }) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [panel, setPanel] = useState(false);
  const drag = useRef<{ x: number; acc: number; moved: boolean } | null>(null);
  const holdUntil = useRef(0);
  const n = FRAMES.length;

  const go = (to: number) => {
    setI((cur) => {
      const next = ((to % n) + n) % n;
      if (next !== cur) {
        setPrev(cur);
        setTimeout(() => setPrev((p) => (p === cur ? null : p)), 380);
      }
      return next;
    });
  };

  // Precarga
  useEffect(() => {
    FRAMES.forEach((f) => { const im = new Image(); im.src = f.src; });
  }, []);

  // Giro automático (no si el usuario prefiere menos movimiento)
  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!drag.current && performance.now() > holdUntil.current) setI((cur) => {
        const next = (cur + 1) % n;
        setPrev(cur);
        setTimeout(() => setPrev((p) => (p === cur ? null : p)), 380);
        return next;
      });
    }, 1150);
    return () => clearInterval(t);
  }, [playing, n]);

  const colors = useMemo(() => Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()), [product]);

  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, acc: 0, moved: false }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    d.acc += dx;
    if (Math.abs(d.acc) > 48) {
      d.moved = true;
      go(i + (d.acc < 0 ? 1 : -1));
      d.acc = 0;
    }
  };
  const onUp = () => { drag.current = null; holdUntil.current = performance.now() + 2500; };

  const cur = FRAMES[i];

  return (
    <div style={{ background: STAGE }} className="text-bordo" id="pasarela">
      <div className="mx-auto grid max-w-[1500px] items-center gap-8 px-4 py-20 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12 md:px-12 md:py-28">
        <div className="order-2 md:order-1">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro-oscuro">Pasarela</p>
          <h2 className="mt-4 text-[clamp(2.4rem,6.4vw,5.6rem)] font-light uppercase leading-[0.92] tracking-[-0.01em]">
            {product.name}
          </h2>
          <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed text-bordo/70">
            Míralo desde todos los ángulos. Arrastra la imagen para girarla o deja que desfile sola.
          </p>
          <p className="mt-4 text-2xl font-semibold">
            {colones(product.price)}
          </p>
          <div className="mt-3 flex items-center gap-2" aria-label="Colores">
            {colors.map(([name, hex]) => <span key={name} title={name} className="h-5 w-5 rounded-full ring-1 ring-bordo/20" style={{ background: hex }} />)}
            <span className="ml-1 text-[0.7rem] uppercase tracking-[0.18em] text-bordo/60">{colors.length} colores · XS–XL</span>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={() => setPanel(true)} className="btn btn-primary">Comprar ahora →</button>
            <Link href={`/producto/${product.slug}`} className="btn btn-outline">Ver detalle</Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2 text-[0.66rem] font-semibold uppercase tracking-[0.16em]">
            {VIEWS.map((v) => (
              <button key={v.label} onClick={() => { go(v.i); setPlaying(false); }} className={`rounded-full border px-4 py-2 transition ${cur.label === v.label ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60 text-bordo hover:border-bordo"}`}>{v.label}</button>
            ))}
            <button onClick={() => setPlaying((p) => !p)} aria-pressed={playing} className={`rounded-full border px-4 py-2 transition ${playing ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60 text-bordo"}`}>{playing ? "Pasarela ▶" : "Pasarela ❚❚"}</button>
          </div>
          <p className="mt-6 max-w-sm text-[0.7rem] leading-relaxed text-bordo/50">Imágenes de demostración generadas con inteligencia artificial a partir del producto real. Se reemplazan por las fotos de la sesión.</p>
        </div>

        <div className="order-1 md:order-2">
          <div
            className="relative mx-auto aspect-[4/5] w-full max-w-[560px] cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[#cfcfd1] shadow-[0_30px_60px_-30px_rgba(57,0,15,.5)] active:cursor-grabbing"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}
            tabIndex={0}
            role="img"
            aria-label={`${product.name}, vista ${cur.label.toLowerCase()}. Arrastra para girar.`}
          >
            {/* eslint-disable @next/next/no-img-element */}
            {prev !== null && (
              <img src={FRAMES[prev].src} alt="" aria-hidden draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ transform: FRAMES[prev].flip ? "scaleX(-1)" : undefined }} />
            )}
            <img key={i} src={cur.src} alt="" draggable={false} className="fade absolute inset-0 h-full w-full object-cover" style={{ transform: cur.flip ? "scaleX(-1)" : undefined, animationDuration: "0.35s" }} />
            {/* eslint-enable @next/next/no-img-element */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-bordo/55 to-transparent px-5 pb-4 pt-12 text-white">
              <span className="text-[0.66rem] font-semibold uppercase tracking-[0.22em]">{cur.label}</span>
              <span className="flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.2em] text-white/80"><IconChevron className="rotate-180" width={14} height={14} /> arrastra <IconChevron width={14} height={14} /></span>
            </div>
            <Star size={22} className="twinkle pointer-events-none absolute right-5 top-5" />
          </div>
          <div className="mx-auto mt-4 flex max-w-[560px] justify-center gap-1.5" aria-hidden>
            {FRAMES.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "bg-metal w-6" : "w-1.5 bg-bordo/25"}`} />)}
          </div>
        </div>
      </div>

      {panel && <AvailabilityPanel product={product} onClose={() => setPanel(false)} />}
    </div>
  );
}
