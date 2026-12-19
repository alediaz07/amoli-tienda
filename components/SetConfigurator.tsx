"use client";

import { useState } from "react";
import Link from "next/link";
import type { PieceChoice, Product, SetPiece, Variant } from "@/lib/types";
import { ALL_SIZES } from "@/lib/types";
import { colones } from "@/lib/format";
import { piecePhoto, purchasable, setPieces, setPrice } from "@/lib/sets";
import { useCart } from "@/lib/state/cart";
import { nextGalleryPhoto } from "@/lib/photo-prefetch";
import { ProductImage } from "./ProductImage";
import { NativePhotoViewer } from "./NativePhotoViewer";

type Mode = SetPiece | "all";
type Picked = { product: Product; variant: Variant };
const button = "rounded-full border px-4 py-2 text-sm font-semibold transition";
const selected = "border-bordo bg-bordo text-white";
const idle = "border-linea bg-papel text-bordo";

function PiecePicker({ title, options, choice, onChoice, onProduct, preview }: {
  title: string;
  options: Product[];
  choice: PieceChoice | null;
  onChoice: (choice: PieceChoice | null) => void;
  onProduct: (id: string) => void;
  preview: boolean;
}) {
  const { used } = useCart();
  const [productId, setProductId] = useState("");
  const [color, setColor] = useState("");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const product = options.find((item) => item.id === productId) ?? options[0];
  if (!product) return <p className="rounded-xl border border-linea p-4 text-beige">{title}: no disponible.</p>;
  const colors = Array.from(new Map(product.variants.map((variant) => [variant.color, variant.colorHex])));
  const activeColor = colors.find(([name]) => name === color)?.[0] ?? colors[0]?.[0] ?? "";
  const photos = piecePhoto(product, activeColor);
  const index = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const variants = ALL_SIZES.flatMap((size) => product.variants.filter((variant) => variant.color === activeColor && variant.size === size));

  return <section className="min-w-0 space-y-3 rounded-2xl border border-linea bg-papel p-3 sm:p-5">
    <h3 className="font-display text-2xl text-bordo">{title}</h3>
    <p className="text-xs text-beige">Elige el tipo, color y talla.</p>
    <div className="flex flex-wrap gap-2">{options.map((option) =>
      <button type="button" key={option.id} aria-pressed={product.id === option.id} className={button + " " + (product.id === option.id ? selected : idle)}
        onClick={() => { setProductId(option.id); onProduct(option.id); setColor(""); setPhotoIndex(0); onChoice(null); }}>{option.name}</button>,
    )}</div>
    <div className="relative h-[min(42svh,380px)] overflow-hidden rounded-xl bg-arena sm:h-[min(55svh,520px)]">
      {photos[index] ? <ProductImage key={photos[index]} src={photos[index]} alt={product.name + " " + activeColor} className="!object-contain" fullQuality galleryPreview nextSrc={nextGalleryPhoto(photos, index, true)} /> : <p className="absolute inset-0 grid place-items-center text-beige">Foto pendiente</p>}
      {photos.length > 1 && <>
        <button type="button" aria-label="Foto anterior" className="absolute left-2 top-1/2 h-10 w-10 rounded-full bg-white/90 text-bordo" onClick={() => setPhotoIndex((index + photos.length - 1) % photos.length)}>‹</button>
        <button type="button" aria-label="Foto siguiente" className="absolute right-2 top-1/2 h-10 w-10 rounded-full bg-white/90 text-bordo" onClick={() => setPhotoIndex((index + 1) % photos.length)}>›</button>
      </>}
      {photos[index] && !photos[index].startsWith("ph:") && <button type="button" className="absolute right-2 bottom-2 rounded-full bg-white/90 px-3 py-2 text-xs text-bordo" onClick={() => setZoom(photos[index])}>Zoom</button>}
    </div>
    {zoom && <NativePhotoViewer src={zoom} alt={product.name} onClose={() => setZoom(null)} />}
    <p className="font-semibold text-bordo">{colones(product.price)}</p>
    <p className="label">Color · {activeColor}</p>
    <div className="flex flex-wrap gap-2">{colors.map(([name, hex]) =>
      <button type="button" key={name} title={name} aria-label={name} aria-pressed={activeColor === name}
        onClick={() => { setColor(name); setPhotoIndex(0); onChoice(null); }}
        className={"h-11 w-11 rounded-full border-2 p-[3px] " + (activeColor === name ? "border-bordo" : "border-transparent")}>
        <span className="block h-full w-full rounded-full ring-1 ring-linea" style={{ background: hex }} />
      </button>,
    )}</div>
    <p className="label">Talla</p>
    <div className="flex flex-wrap gap-3">{variants.map((variant) => {
      const out = !purchasable(variant, preview ? 0 : used(product.id, variant.id));
      const chosen = choice?.productId === product.id && choice.variantId === variant.id;
      return <button type="button" key={variant.id} disabled={out} aria-pressed={chosen}
        onClick={() => onChoice({ productId: product.id, variantId: variant.id })}
        className={"h-11 min-w-11 rounded-full bg-bordo px-3 font-semibold text-white transition-transform motion-reduce:transition-none " + (chosen ? "scale-110 ring-4 ring-bordo/25 ring-offset-2" : "") + (out ? " opacity-40 line-through" : "")}>{variant.size}</button>;
    })}</div>
    {variants.some((variant) => variant.id === choice?.variantId && variant.preorder && variant.stock === 0) && <p className="text-xs text-beige">Disponible en pre-orden.</p>}
  </section>;
}

export function SetConfigurator({ product, products, preview = false }: { product: Product; products: Product[]; preview?: boolean }) {
  const { add, addSet, used } = useCart();
  const [mode, setMode] = useState<Mode>("all");
  const [top, setTop] = useState<PieceChoice | null>(null);
  const [short, setShort] = useState<PieceChoice | null>(null);
  const [leggings, setLeggings] = useState<PieceChoice | null>(null);
  const [topId, setTopId] = useState("");
  const [shortId, setShortId] = useState("");
  const [leggingId, setLeggingId] = useState("");
  const active = product.setConfig?.allowSeparate ? mode : "all";
  const tops = setPieces(product, products, "top");
  const shorts = setPieces(product, products, "short");
  const leggingOptions = setPieces(product, products, "leggings");
  const pick = (list: Product[], choice: PieceChoice | null): Picked | null => {
    const chosenProduct = list.find((item) => item.id === choice?.productId);
    const variant = chosenProduct?.variants.find((item) => item.id === choice?.variantId);
    return chosenProduct && variant && purchasable(variant, preview ? 0 : used(chosenProduct.id, variant.id))
      ? { product: chosenProduct, variant }
      : null;
  };
  const pickedTop = pick(tops, top);
  const pickedShort = pick(shorts, short);
  const pickedLeggings = pick(leggingOptions, leggings);
  const topProduct = tops.find((item) => item.id === topId) ?? tops[0];
  const shortProduct = shorts.find((item) => item.id === shortId) ?? shorts[0];
  const leggingProduct = leggingOptions.find((item) => item.id === leggingId) ?? leggingOptions[0];
  const ready = active === "all"
    ? !!pickedTop && !!pickedShort && !!pickedLeggings
    : active === "top" ? !!pickedTop : active === "short" ? !!pickedShort : !!pickedLeggings;
  const price = active === "all" && topProduct && shortProduct && leggingProduct
    ? setPrice(product, topProduct, shortProduct, leggingProduct)
    : active === "top" ? topProduct?.price : active === "short" ? shortProduct?.price : leggingProduct?.price;

  const reset = (next: Mode) => {
    setMode(next);
    setTop(null); setShort(null); setLeggings(null);
    setTopId(""); setShortId(""); setLeggingId("");
  };

  return <div className="space-y-5">
    {product.setConfig?.allowSeparate && <div role="group" aria-label="Prenda" className="flex flex-wrap gap-2">
      {([["top", "Top"], ["short", "Short"], ["leggings", "Leggings"], ["all", "Set completo"]] as const).map(([value, label]) =>
        <button type="button" key={value} aria-pressed={active === value} className={button + " " + (active === value ? selected : idle)} onClick={() => reset(value)}>{label}</button>,
      )}
    </div>}
    <div className={"grid gap-4 " + (active === "all" ? "lg:grid-cols-3" : "max-w-xl")}>
      {(active === "all" || active === "top") && <PiecePicker key={"top-" + active} title="Top" options={tops} choice={top} onChoice={setTop} onProduct={setTopId} preview={preview} />}
      {(active === "all" || active === "short") && <PiecePicker key={"short-" + active} title="Short" options={shorts} choice={short} onChoice={setShort} onProduct={setShortId} preview={preview} />}
      {(active === "all" || active === "leggings") && <PiecePicker key={"leggings-" + active} title="Leggings" options={leggingOptions} choice={leggings} onChoice={setLeggings} onProduct={setLeggingId} preview={preview} />}
    </div>
    <div className="space-y-2">
      <p className="text-xl font-semibold text-bordo">{price !== undefined ? colones(price) : "Selecciona el tipo, color y talla de cada prenda"}</p>
      <button type="button" disabled={!ready || preview} className="btn btn-primary w-full disabled:opacity-50" onClick={() => {
        if (active === "all" && pickedTop && pickedShort && pickedLeggings) {
          addSet(product, {
            top: { productId: pickedTop.product.id, variantId: pickedTop.variant.id },
            short: { productId: pickedShort.product.id, variantId: pickedShort.variant.id },
            leggings: { productId: pickedLeggings.product.id, variantId: pickedLeggings.variant.id },
          });
          return;
        }
        const choice = active === "top" ? pickedTop : active === "short" ? pickedShort : pickedLeggings;
        if (choice) add(choice.product, choice.variant);
      }}>{preview ? "Vista previa" : "Agregar al carrito"}</button>
      {!preview && <Link href="/guia-de-tallas" className="text-sm underline text-beige">Guía de tallas</Link>}
    </div>
  </div>;
}
