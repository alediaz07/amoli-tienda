"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { Logo } from "@/components/Logo";
import { OptionSwitcher } from "@/components/OptionSwitcher";
import { ProductImage } from "@/components/ProductImage";
import { IconBag, IconChevron, IconInstagram, IconSwap, IconTruck, IconWhatsApp } from "@/components/ui";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { useData } from "@/lib/state/data";
import { CATEGORIES, type Product } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";

/* OPCIÓN C — «Shop Fresh»: clara, rosada, tienda primero. Compra rápida sin salir de la tarjeta. */
const PINK = "#f6d9e1";
const PINK_DEEP = "#e7b6c6";

export default function OptionC() {
  const { products, settings } = useData();
  const { count, setOpen, add } = useCart();
  const [cat, setCat] = useState("todo");
  const list = useMemo(() => products.filter((p) => p.active && (cat === "todo" || p.category === cat)), [products, cat]);
  const byName = (n: string) => products.find((p) => p.name === n);
  const setElan = byName("Set Élan");
  const rose = byName("Set Rosé");
  const aura = byName("Enterizo Aura");

  return (
    <div className="bg-white text-bordo">
      {/* TOP BAR */}
      <div className="flex items-center justify-center gap-6 px-4 py-2 text-[0.72rem] font-semibold" style={{ background: PINK }}>
        <span className="flex items-center gap-1.5"><IconTruck width={16} height={16} /> Envío gratis desde {colones(settings.shipping.freeThreshold)}</span>
        <span className="hidden items-center gap-1.5 sm:flex"><IconSwap width={16} height={16} /> Cambio de talla gratis</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-bordo/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
          <Logo height={34} />
          <nav className="no-scrollbar hidden items-center gap-1 md:flex">
            {[{ id: "todo", label: "Todo" }, ...CATEGORIES].map((c) => (
              <button key={c.id} onClick={() => { setCat(c.id); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-full px-4 py-2 text-[0.8rem] font-semibold transition hover:bg-[#f6d9e1]">{c.label}</button>
            ))}
          </nav>
          <button onClick={() => setOpen(true)} aria-label={`Carrito, ${count}`} className="flex items-center gap-2 rounded-full bg-bordo px-4 py-2.5 text-white">
            <IconBag width={20} height={20} /><span className="text-sm font-bold">{count}</span>
          </button>
        </div>
      </header>

      {/* BENTO HERO */}
      <section className="mx-auto max-w-7xl px-4 pt-5 md:px-8 md:pt-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2 md:gap-4">
          <Link href={`/producto/${setElan?.slug ?? ""}`} className="group relative col-span-2 row-span-2 min-h-[420px] overflow-hidden rounded-[2rem] bg-[#ded6d2] md:min-h-[560px]">
            <Image src="/brand/set-borgona.jpg" alt="Set Élan" fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-cover object-top transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-bordo/70 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
              <span className="inline-block -rotate-2 rounded-full bg-[#f6d9e1] px-3 py-1 text-[0.7rem] font-extrabold uppercase text-bordo">Favorita</span>
              <h1 className="mt-3 text-4xl font-extrabold leading-[0.95] tracking-tight md:text-6xl">Del gym<br />al brunch.</h1>
              <p className="mt-3 text-sm font-medium text-white/90">Set Élan · {setElan ? colones(setElan.price) : ""}</p>
            </div>
          </Link>
          <Link href="/tienda?cat=sets" className="relative flex min-h-[170px] flex-col justify-between overflow-hidden rounded-[2rem] p-5" style={{ background: PINK }}>
            <span className="text-[0.7rem] font-extrabold uppercase tracking-wide">Nuevo</span>
            <p className="text-2xl font-extrabold leading-tight">Sets que<br />lo tienen todo</p>
            <IconChevron className="self-end" />
          </Link>
          <Link href={`/producto/${rose?.slug ?? ""}`} className="group relative min-h-[170px] overflow-hidden rounded-[2rem] bg-[#e9e4e1]">
            <Image src="/brand/top-rosa.jpg" alt="Set Rosé" fill sizes="25vw" className="object-cover transition duration-700 group-hover:scale-105" />
            <span className="absolute left-3 top-3 rotate-3 rounded-full bg-white px-3 py-1 text-[0.7rem] font-extrabold">{rose ? colones(rose.price) : ""}</span>
          </Link>
          <div className="flex min-h-[170px] flex-col justify-between rounded-[2rem] bg-bordo p-5 text-white">
            <p className="text-[0.7rem] font-extrabold uppercase tracking-wide text-[#f6d9e1]">Tallas</p>
            <p className="text-5xl font-extrabold leading-none">XS<span className="text-[#e7b6c6]">–</span>XL</p>
            <p className="text-xs text-white/70">Hecha para cuerpos reales</p>
          </div>
          <Link href={`/producto/${aura?.slug ?? ""}`} className="group relative min-h-[170px] overflow-hidden rounded-[2rem] bg-[#ded6d2]">
            <Image src="/brand/enterizo.jpg" alt="Enterizo Aura" fill sizes="25vw" className="object-cover object-top transition duration-700 group-hover:scale-105" />
            <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-[0.7rem] font-extrabold">Enterizo Aura</span>
          </Link>
        </div>
      </section>

      {/* TIENDA RÁPIDA */}
      <section id="shop" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-6 pt-14 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Compra en un toque</h2>
          <p className="hidden text-sm font-medium text-bordo/60 md:block">Elige tu talla y se agrega al carrito.</p>
        </div>
        <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {[{ id: "todo", label: "Todo" }, ...CATEGORIES].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition ${cat === c.id ? "bg-bordo text-white" : "bg-[#f6d9e1]/60 hover:bg-[#f6d9e1]"}`}>{c.label}</button>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {list.map((p) => <QuickCard key={p.id} p={p} onAdd={add} />)}
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section className="mt-16" style={{ background: PINK }}>
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-14 md:grid-cols-3 md:px-8">
          {[
            ["1", "Elige talla", "Ves la disponibilidad al instante."],
            ["2", "Llena tus datos", "Menos de un minuto."],
            ["3", "Confirma por WhatsApp", "Te abrimos el chat con tu pedido listo."],
          ].map(([n, t, d]) => (
            <div key={n} className="flex items-center gap-4 rounded-3xl bg-white p-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-bordo text-2xl font-extrabold text-white">{n}</span>
              <div><p className="font-extrabold">{t}</p><p className="text-sm text-bordo/70">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 md:px-8">
        <h2 className="text-center text-3xl font-extrabold tracking-tight md:text-4xl">Preguntas frecuentes</h2>
        <div className="mt-8 space-y-3">
          {[
            ["¿Cómo sé mi talla?", "Tenemos una guía con medidas de busto, cintura y cadera. Si estás entre dos tallas, elige la mayor. Y tu primer cambio es gratis."],
            ["¿Cuánto tarda el envío?", `GAM: 1–2 días hábiles (${colones(settings.shipping.gamFee)}). Resto del país: 3–5 días (${colones(settings.shipping.restoFee)}). Gratis desde ${colones(settings.shipping.freeThreshold)}.`],
            ["¿Cómo pago?", "Por SINPE Móvil, transferencia o contra entrega en el GAM. Te damos los datos por WhatsApp al confirmar."],
            ["¿Puedo cambiar mi pedido?", "Sí, cambio de talla gratis durante 7 días con la prenda sin usar y con etiquetas."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-bordo/10 p-5 open:bg-[#f6d9e1]/40">
              <summary className="flex cursor-pointer list-none items-center justify-between font-bold">{q}<span className="text-2xl font-light transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-bordo/75">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-bordo px-4 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row md:px-8">
          <Logo variant="white" height={40} href={null} />
          <p className="text-center text-sm font-semibold">Made to Empower. Move with Elegance. 🇨🇷</p>
          <div className="flex gap-3">
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"><IconInstagram /></a>
            <a href={whatsappUrl(settings.whatsappNumber, "Hola AMOLÍ 💛")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1f9d55]"><IconWhatsApp /></a>
          </div>
        </div>
      </footer>

      <OptionSwitcher current="C" />
      <CartDrawer />
    </div>
  );
}

/** Tarjeta con compra rápida: tocar una talla la agrega al carrito. */
function QuickCard({ p, onAdd }: { p: Product; onAdd: (p: Product, v: Product["variants"][number], q?: number) => void }) {
  const first = p.variants[0]?.color;
  const sizes = p.variants.filter((v) => v.color === first);
  const total = p.variants.reduce((s, v) => s + v.stock, 0);
  return (
    <div className="group">
      <Link href={`/producto/${p.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-3xl bg-[#f3eeeb]">
        <div className="absolute inset-0 transition duration-500 group-hover:scale-105"><ProductImage src={p.images[0]} alt={p.name} /></div>
        {p.isNew && <span className="absolute left-3 top-3 -rotate-3 rounded-full px-3 py-1 text-[0.68rem] font-extrabold uppercase" style={{ background: PINK_DEEP }}>Nuevo</span>}
        {total === 0 && <span className="absolute inset-0 flex items-center justify-center bg-white/60 text-sm font-extrabold uppercase">Agotado</span>}
      </Link>
      <div className="mt-3 px-1">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/producto/${p.slug}`} className="text-sm font-extrabold leading-tight">{p.name}</Link>
          <p className="text-sm font-extrabold">{colones(p.price)}</p>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={`Agregar ${p.name} por talla`}>
          {sizes.map((v) => (
            <button key={v.id} disabled={v.stock === 0 && !v.preorder} onClick={() => onAdd(p, v)} aria-label={`Agregar ${p.name} talla ${v.size}`} className="h-9 min-w-9 rounded-full border border-bordo/25 px-2.5 text-xs font-bold transition hover:bg-bordo hover:text-white disabled:cursor-not-allowed disabled:text-bordo/30 disabled:line-through">{v.size}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
