"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import type { Product } from "@/lib/types";
import { AvailabilityPanel } from "./AvailabilityPanel";
import { IconChevron, Star } from "./ui";

const STAGE = "#f4efea";
const AUTO_ADVANCE_MS = 2000;

// Fotos de la sesión: 3682, 3681 y 3680, en ese orden.
const FRAMES = [
  { src: "/brand/spin/siren/front.webp", label: "Frente" },
  { src: "/brand/spin/siren/angled-front.webp", label: "Frente ladeado" },
  { src: "/brand/spin/siren/angled-back.webp", label: "Espalda en tres cuartos" },
];

export function SpinLook({ product }: { product: Product }) {
  const [i, setI] = useState(0);
  const [panel, setPanel] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; acc: number } | null>(null);

  const step = (direction: number) => {
    setI((cur) => Math.max(0, Math.min(FRAMES.length - 1, cur + direction)));
  };

  useEffect(() => {
    const node = stage.current;
    if (!node || !("IntersectionObserver" in window)) { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !autoPlay || panel) return;
    const timer = window.setInterval(() => {
      if (drag.current || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setI((cur) => (cur + 1) % FRAMES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [inView, autoPlay, panel, i]);

  const colors = useMemo(() => Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()), [product]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = { pointerId: e.pointerId, x: e.clientX, acc: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    d.acc += e.clientX - d.x;
    d.x = e.clientX;
    if (Math.abs(d.acc) >= 48) {
      step(d.acc < 0 ? 1 : -1);
      d.acc = 0;
    }
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === e.pointerId) drag.current = null;
  };

  const cur = FRAMES[i];

  return (
    <div style={{ background: STAGE }} className="text-bordo" id="pasarela" ref={stage}>
      <div className="mx-auto grid w-full min-w-0 max-w-[1500px] grid-cols-[minmax(0,1fr)] items-center gap-4 px-4 py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12 md:px-12 md:py-28">
        <div className="order-2 min-w-0 md:order-1">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.4em] text-oro-oscuro">Pasarela</p>
          <h2 className="mt-3 text-[clamp(1.9rem,6.4vw,5.6rem)] font-light uppercase leading-[0.92] tracking-[-0.01em]">
            {product.name}
          </h2>
          <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed text-bordo/70">
            Explora tres vistas del enterizo en movimiento. Desliza la foto o elige un ángulo.
          </p>
          <p className="mt-4 text-2xl font-semibold">
            {colones(product.price)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Colores">
            {colors.map(([name, hex]) => <span key={name} title={name} className="h-5 w-5 rounded-full ring-1 ring-bordo/20" style={{ background: hex }} />)}
            <span className="ml-1 text-[0.7rem] uppercase tracking-[0.18em] text-bordo/60">{colors.length} colores · XS–XL</span>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 md:mt-7">
            <button onClick={() => setPanel(true)} className="btn btn-primary">Comprar ahora →</button>
            <Link href={`/producto/${product.slug}`} className="btn btn-outline">Ver detalle</Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 md:mt-8 text-[0.66rem] font-semibold uppercase tracking-[0.16em]">
            {FRAMES.map(({ label }, index) => (
              <button key={label} type="button" onClick={() => setI(index)} aria-pressed={i === index} className={`min-h-11 rounded-full border px-3 py-2 transition md:px-4 ${i === index ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/60 text-bordo hover:border-bordo"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="order-1 min-w-0 md:order-2">
          <div
            className="relative mx-auto aspect-[4/5] w-full max-w-[560px] cursor-grab touch-pan-y select-none overflow-hidden rounded-2xl bg-[#cfcfd1] md:rounded-[2rem] shadow-[0_30px_60px_-30px_rgba(57,0,15,.5)] active:cursor-grabbing"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onLostPointerCapture={onUp}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              step(e.key === "ArrowRight" ? 1 : -1);
            }}
            tabIndex={0}
            role="group"
            aria-label="Vistas del enterizo. Desliza o usa las flechas del teclado."
          >
            {/* eslint-disable @next/next/no-img-element */}
            <img key={i} src={cur.src} alt={`${product.name}: ${cur.label.toLowerCase()}`} draggable={false} loading="lazy" decoding="async" width={900} height={1125} className="fade absolute inset-0 h-full w-full object-cover" />
            {/* eslint-enable @next/next/no-img-element */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-bordo/55 to-transparent px-3 pb-3 pt-10 md:px-5 md:pb-4 md:pt-12 text-white">
              <span className="text-[0.66rem] font-semibold uppercase tracking-[0.22em]">{cur.label}</span>
              <span className="flex shrink-0 items-center gap-1 text-[0.62rem] uppercase tracking-[0.2em] text-white/80"><IconChevron className="rotate-180" width={14} height={14} /> desliza <IconChevron width={14} height={14} /></span>
            </div>
            <Star size={22} className="twinkle pointer-events-none absolute right-5 top-5" />
          </div>
          <div className="mx-auto mt-4 flex max-w-[560px] justify-center gap-1.5" aria-hidden>
            {FRAMES.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "bg-metal w-6" : "w-1.5 bg-bordo/25"}`} />)}
          </div>
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => setAutoPlay((playing) => !playing)}
              className="min-h-11 rounded-full px-3 py-2 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-bordo/70 hover:text-bordo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo"
            >
              {autoPlay ? "Pausar giro automático" : "Reanudar giro automático"}
            </button>
          </div>
        </div>
      </div>

      {panel && <AvailabilityPanel product={product} onClose={() => setPanel(false)} />}
    </div>
  );
}
