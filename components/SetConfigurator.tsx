"use client";

import { useState } from "react";
import Link from "next/link";
import type { PieceChoice, Product, Variant } from "@/lib/types";
import { ALL_SIZES } from "@/lib/types";
import { colones } from "@/lib/format";
import { piecePhoto, purchasable, setPieces, setPrice } from "@/lib/sets";
import { useCart } from "@/lib/state/cart";
import { nextGalleryPhoto } from "@/lib/photo-prefetch";
import { ProductImage } from "./ProductImage";
import { NativePhotoViewer } from "./NativePhotoViewer";

type Mode = "upper" | "lower" | "both";
type Picked = { product: Product; variant: Variant };
const button = "rounded-full border px-4 py-2 text-sm font-semibold transition";
const selected = "border-bordo bg-bordo text-white";
const idle = "border-linea bg-papel text-bordo";

function PiecePicker({ title, options, choice, onChoice, onProduct, preview }: { title: string; options: Product[]; choice: PieceChoice | null; onChoice: (c: PieceChoice | null) => void; onProduct: (id: string) => void; preview: boolean }) {
  const { used } = useCart();
  const [productId, setProductId] = useState("");
  const [color, setColor] = useState("");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const p = options.find(p => p.id === productId) ?? options[0];
  if (!p) return <p className="rounded-xl border border-linea p-4 text-beige">{title}: no disponible.</p>;
  const colors = Array.from(new Map(p.variants.map(v => [v.color, v.colorHex])));
  const activeColor = colors.find(([c]) => c === color)?.[0] ?? colors[0]?.[0] ?? "";
  const photos = piecePhoto(p, activeColor);
  const index = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const variants = ALL_SIZES.flatMap(size => p.variants.filter(v => v.color === activeColor && v.size === size));
  return <section className="min-w-0 space-y-3 rounded-2xl border border-linea bg-papel p-3 sm:p-5">
    <h3 className="font-display text-2xl text-bordo">{title}</h3>
    <div className="flex flex-wrap gap-2">{options.map(o => <button type="button" key={o.id} aria-pressed={p.id === o.id} className={button + " " + (p.id === o.id ? selected : idle)} onClick={() => {setProductId(o.id);onProduct(o.id);setColor("");setPhotoIndex(0);onChoice(null);}}>{o.name}</button>)}</div>
    <div className="relative h-[clamp(210px,52vw,280px)] overflow-hidden rounded-xl bg-arena sm:h-[min(38svh,320px)] lg:h-[min(52svh,460px)] xl:h-[min(58svh,500px)]">
      {photos[index] ? <ProductImage key={photos[index]} src={photos[index]} alt={p.name + " " + activeColor} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 500px" fullQuality galleryPreview fit="contain" nextSrc={nextGalleryPhoto(photos, index, true)} /> : <p className="absolute inset-0 grid place-items-center text-beige">Foto pendiente</p>}
      {photos.length > 1 && <><button type="button" aria-label="Foto anterior" className="absolute left-2 top-1/2 h-10 w-10 rounded-full bg-white/90 text-bordo" onClick={() => setPhotoIndex((index + photos.length - 1) % photos.length)}>‹</button><button type="button" aria-label="Foto siguiente" className="absolute right-2 top-1/2 h-10 w-10 rounded-full bg-white/90 text-bordo" onClick={() => setPhotoIndex((index + 1) % photos.length)}>›</button></>}
      {photos[index] && !photos[index].startsWith("ph:") && <button type="button" className="absolute right-2 bottom-2 rounded-full bg-white/90 px-3 py-2 text-xs text-bordo" onClick={() => setZoom(photos[index])}>Zoom</button>}
    </div>
    {zoom && <NativePhotoViewer src={zoom} alt={p.name} onClose={() => setZoom(null)} />}
    <p className="font-semibold text-bordo">{colones(p.price)}</p>
    <p className="label">Color · {activeColor}</p>
    <div className="flex flex-wrap gap-2">{colors.map(([c, hex]) => <button type="button" key={c} title={c} aria-label={c} aria-pressed={activeColor === c} onClick={() => {setColor(c);setPhotoIndex(0);onChoice(null);}} className={"h-11 w-11 rounded-full border-2 p-[3px] " + (activeColor === c ? "border-bordo" : "border-transparent")}><span className="block h-full w-full rounded-full ring-1 ring-linea" style={{background:hex}} /></button>)}</div>
    <p className="label">Talla</p>
    <div className="flex flex-wrap gap-3">{variants.map(v => {
      const out = !purchasable(v, preview ? 0 : used(p.id,v.id));
      const chosen = choice?.productId === p.id && choice.variantId === v.id;
      return <button type="button" key={v.id} disabled={out} aria-pressed={chosen} onClick={() => onChoice({productId:p.id,variantId:v.id})} className={"h-11 min-w-11 rounded-full bg-bordo px-3 font-semibold text-white transition-transform motion-reduce:transition-none " + (chosen ? "scale-110 ring-4 ring-bordo/25 ring-offset-2" : "") + (out ? " opacity-40 line-through" : "")}>{v.size}</button>;
    })}</div>
    {variants.some(v => v.id === choice?.variantId && v.preorder && v.stock === 0) && <p className="text-xs text-beige">Disponible en pre-orden.</p>}
  </section>;
}

export function SetConfigurator({ product, products, preview = false }: { product: Product; products: Product[]; preview?: boolean }) {
  const { add, addSet, used } = useCart();
  const [mode, setMode] = useState<Mode>("both");
  const [upper, setUpper] = useState<PieceChoice | null>(null);
  const [lower, setLower] = useState<PieceChoice | null>(null);
  const [upperId, setUpperId] = useState("");
  const [lowerId, setLowerId] = useState("");
  const active = product.setConfig?.allowSeparate ? mode : "both";
  const uppers = setPieces(product, products, "upper"), lowers = setPieces(product, products, "lower");
  const pick = (list: Product[], c: PieceChoice | null): Picked | null => {
    const p = list.find(p => p.id === c?.productId);
    const v = p?.variants.find(v => v.id === c?.variantId);
    return p && v && purchasable(v, preview ? 0 : used(p.id,v.id)) ? {product:p,variant:v} : null;
  };
  const u = pick(uppers,upper), l = pick(lowers,lower);
  const upperProduct = uppers.find(p => p.id === upperId) ?? uppers[0], lowerProduct = lowers.find(p => p.id === lowerId) ?? lowers[0];
  const ready = active === "both" ? !!u && !!l : active === "upper" ? !!u : !!l;
  const price = active === "both" && upperProduct && lowerProduct ? setPrice(product,upperProduct,lowerProduct) : active === "upper" ? upperProduct?.price : active === "lower" ? lowerProduct?.price : undefined;
  return <div className="space-y-5">
    {product.setConfig?.allowSeparate && <div role="group" aria-label="Prenda" className="flex flex-wrap gap-2">{([["upper","Superior"],["lower","Inferior"],["both","Set completo"]] as const).map(([value,label]) => <button type="button" key={value} aria-pressed={active===value} className={button+" "+(active===value?selected:idle)} onClick={()=>{setMode(value);setUpper(null);setLower(null);setUpperId("");setLowerId("");}}>{label}</button>)}</div>}
    <div className={"grid gap-4 " + (active==="both" ? "sm:grid-cols-2" : "")}>
      {active!=="lower" && <PiecePicker key={"upper"+active} title="Prenda superior" options={uppers} choice={upper} onChoice={setUpper} onProduct={setUpperId} preview={preview}/>}
      {active!=="upper" && <PiecePicker key={"lower"+active} title="Prenda inferior" options={lowers} choice={lower} onChoice={setLower} onProduct={setLowerId} preview={preview}/>}
    </div>
    <div className="space-y-2">
      <p className="text-xl font-semibold text-bordo">{price !== undefined ? colones(price) : "Selecciona las prendas y tallas"}</p>
      <button type="button" disabled={!ready || preview} className="btn btn-primary w-full disabled:opacity-50" onClick={() => {if(active==="both" && u && l) addSet(product,{upper:{productId:u.product.id,variantId:u.variant.id},lower:{productId:l.product.id,variantId:l.variant.id}});else {const choice=active==="upper"?u:l;if(choice)add(choice.product,choice.variant);}}}>{preview ? "Vista previa" : "Agregar al carrito"}</button>
      {!preview && <Link href="/guia-de-tallas" className="text-sm underline text-beige">Guía de tallas</Link>}
    </div>
  </div>;
}
