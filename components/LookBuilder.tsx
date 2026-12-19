"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { setPieces } from "@/lib/sets";
import { ALL_SIZES, type Product, type Size } from "@/lib/types";
import { SetConfigurator } from "./SetConfigurator";
import { nextGalleryPhoto } from "@/lib/photo-prefetch";
import { ProductImage } from "./ProductImage";
import { NativePhotoViewer } from "./NativePhotoViewer";

const PHOTO_SIZES = "(min-width: 1232px) 562px, (min-width: 768px) calc(51vw - 70px), 100vw";
const HOVER_PREVIEW_MS = 1800;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function galleryFor(product: Product, products: Product[]) {
  const own = [...product.images, ...Object.values(product.colorImages ?? {}).flat()];
  const pieces = product.setConfig
    ? (["top", "short", "leggings"] as const)
        .flatMap((piece) => setPieces(product, products, piece))
        .flatMap((item) => [...item.images, ...Object.values(item.colorImages ?? {}).flat()])
    : [];
  return Array.from(new Set([...own, ...pieces])).filter((src) => !src.startsWith("ph:"));
}

/**
 * «Elige tu look»: fotos reales de la sesión. Se elige prenda, color y talla;
 * las fotos cambian con el color. El Bolero Halo se puede sumar al Enterizo Flare
 * en Petróleo (hay fotos reales de esa combinación).
 */
export function LookBuilder({ products }: { products: Product[] }) {
  const { add } = useCart();
  const list = useMemo(() => products.filter((p) => p.active && p.images.length > 0 && !p.images[0].startsWith("ph:")), [products]);
  const [pid, setPid] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [withBolero, setWithBolero] = useState(false);
  const [idx, setIdx] = useState(0);
  const [nativePhoto, setNativePhoto] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [hoverPid, setHoverPid] = useState<string | null>(null);
  const [previewIdx, setPreviewIdx] = useState<Record<string, number>>({});
  const touch = useRef<number | null>(null);
  const selector = useRef<HTMLDivElement | null>(null);

  const bolero = list.find((p) => norm(p.name).includes("bolero"));
  const mainList = list;
  const product = list.find((p) => p.id === pid) ?? mainList[0];

  useEffect(() => {
    if (!hoverPid) return;
    const hovered = mainList.find((p) => p.id === hoverPid);
    const gallery = hovered ? galleryFor(hovered, products) : [];
    if (gallery.length < 2) return;

    const timer = window.setInterval(() => {
      setPreviewIdx((current) => ({
        ...current,
        [hoverPid]: ((current[hoverPid] ?? 0) + 1) % gallery.length,
      }));
    }, HOVER_PREVIEW_MS);

    return () => window.clearInterval(timer);
  }, [hoverPid, mainList, products]);

  if (!product) return null;

  const colors = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()).filter(([name]) => !(product.id === "p4" && name === "Dusty pink" && !product.colorImages?.[name]?.length));
  const activeColor = colors.find(([c]) => c === color)?.[0] ?? colors[0]?.[0] ?? "";
  const canBolero = !!bolero && product !== bolero && norm(product.name).includes("flare") && norm(activeColor) === "petroleo";
  const combo = canBolero && withBolero;
  const photos = combo ? bolero!.images : product.colorImages?.[activeColor] ?? product.images;
  const i = Math.max(0, Math.min(idx, photos.length - 1));
  const missingPhoto = photos.length === 0;
  const sizes = ALL_SIZES.map((s) => product.variants.find((v) => v.color === activeColor && v.size === s)).filter(Boolean) as Product["variants"];
  const total = product.price + (combo ? bolero!.price : 0);

  const go = (d: number) => {
    if (photos.length < 2) return;
    setIdx((x) => (Math.min(x, photos.length - 1) + d + photos.length) % photos.length);
  };
  const reset = () => { setIdx(0); setMsg(null); setNativePhoto(null); touch.current = null; };

  const addToCart = () => {
    const v = sizes.find((x) => x.size === size);
    if (!v) return setMsg("Elige tu talla.");
    if (v.stock <= 0 && !v.preorder) return setMsg("Esa talla está agotada.");
    add(product, v, 1);
    if (combo) {
      const bv = bolero!.variants.find((x) => x.size === size) ?? bolero!.variants[0];
      if (bv && (bv.stock > 0 || bv.preorder)) add(bolero!, bv, 1);
    }
    setMsg("Agregado al carrito ✓");
  };

  return (
    <div className="bg-[#f4efea] px-4 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow text-center">La colección</p>
        <h2 className="font-display mt-2 text-center text-[clamp(2.2rem,5vw,4rem)] leading-none text-bordo">Elige tu look</h2>

        <div className="relative mt-8">
          <button
            type="button"
            aria-label="Ver productos anteriores"
            onClick={() => selector.current?.scrollBy({ left: -Math.max(280, selector.current.clientWidth * 0.8), behavior: "smooth" })}
            className="absolute -left-2 top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-bordo/10 bg-white/90 text-2xl text-bordo shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white md:grid"
          >
            ‹
          </button>
          <div
            ref={selector}
            className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-1 pb-3 md:gap-5 md:px-5"
            role="tablist"
            aria-label="Prendas"
          >
            {mainList.map((p) => {
              const selected = p.id === product.id;
              const gallery = galleryFor(p, products);
              const cardIndex = Math.min(previewIdx[p.id] ?? 0, Math.max(0, gallery.length - 1));
              const cover = gallery[cardIndex] ?? p.images[0];
              const thumbs = gallery.slice(0, 4);

              const chooseProduct = (photoIndex = 0) => {
                setPid(p.id);
                setColor(null);
                setSize(null);
                setWithBolero(false);
                reset();
                setPreviewIdx((current) => ({ ...current, [p.id]: photoIndex }));
              };

              return (
                <div
                  key={p.id}
                  onMouseEnter={() => gallery.length > 1 && setHoverPid(p.id)}
                  onMouseLeave={() => {
                    setHoverPid((current) => current === p.id ? null : current);
                    setPreviewIdx((current) => ({ ...current, [p.id]: 0 }));
                  }}
                  className={`group relative w-[35vw] max-w-[158px] shrink-0 snap-start overflow-hidden rounded-[1.35rem] border bg-white shadow-sm transition duration-300 sm:w-[25vw] md:w-[18.33vw] md:max-w-[183px] ${selected ? "border-bordo ring-2 ring-bordo/20 shadow-lg" : "border-bordo/10 hover:-translate-y-1 hover:border-bordo/35 hover:shadow-md"}`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => chooseProduct(cardIndex)}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-bordo"
                  >
                    <span className="relative block h-[52.5vw] max-h-[237.5px] overflow-hidden bg-arena sm:h-[37.5vw] md:h-[27.5vw] md:max-h-[275px]">
                      <ProductImage
                        key={cover}
                        src={cover}
                        alt={p.name}
                        sizes="(max-width: 639px) 42vw, (max-width: 767px) 30vw, 220px"
                        className="!object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                        galleryPreview
                        nextSrc={gallery.length > 1 ? gallery[(cardIndex + 1) % gallery.length] : undefined}
                      />
                      {selected && (
                        <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-bordo text-sm text-white shadow" aria-hidden>
                          ✓
                        </span>
                      )}
                    </span>
                    <span className={`block min-h-[4.8rem] px-3 py-3 text-center transition ${selected ? "bg-bordo text-white" : "text-bordo"}`}>
                      <span className="block text-[0.68rem] font-semibold uppercase leading-snug tracking-[0.12em]">{p.name}</span>
                      <span className={`mt-1 block text-sm font-semibold ${selected ? "text-white/90" : "text-bordo"}`}>{colones(p.price)}</span>
                    </span>
                  </button>

                  {thumbs.length > 1 && (
                    <div className={`flex min-h-14 items-center justify-center gap-1.5 border-t px-2 py-2 ${selected ? "border-white/15 bg-bordo" : "border-bordo/10 bg-white"}`} aria-label={`Fotos de ${p.name}`}>
                      {thumbs.map((src, thumbIndex) => (
                        <button
                          key={src}
                          type="button"
                          aria-label={`Ver foto ${thumbIndex + 1} de ${p.name}`}
                          aria-pressed={cardIndex === thumbIndex}
                          onClick={() => chooseProduct(thumbIndex)}
                          className={`relative h-9 w-8 shrink-0 overflow-hidden rounded-md border-2 bg-arena transition ${cardIndex === thumbIndex ? selected ? "border-white" : "border-bordo" : "border-transparent opacity-65 hover:opacity-100"}`}
                        >
                          <ProductImage src={src} alt="" sizes="32px" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            aria-label="Ver más productos"
            onClick={() => selector.current?.scrollBy({ left: Math.max(280, selector.current.clientWidth * 0.8), behavior: "smooth" })}
            className="absolute -right-2 top-[42%] z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-bordo/10 bg-white/90 text-2xl text-bordo shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white md:grid"
          >
            ›
          </button>
          <p className="mt-1 text-center text-[0.62rem] uppercase tracking-[0.2em] text-beige md:hidden">
            Desliza para ver más prendas
          </p>
        </div>

        {product.setConfig ? <div className="mt-8"><SetConfigurator key={product.id} product={product} products={products}/></div> : <div className="mt-6 grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5 md:mt-10 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-14">
          <div className="mx-auto w-[calc(min(64svh,620px)*2/3)] max-w-full min-w-0 md:mx-0 md:w-[calc(min(68svh,680px)*2/3)]">
            {nativePhoto && <NativePhotoViewer src={nativePhoto} alt={product.name} onClose={() => setNativePhoto(null)} />}
            <div
              className="relative h-[min(64svh,620px)] overflow-hidden rounded-[2rem] bg-arena md:h-[min(68svh,680px)]"
              onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => { if (touch.current != null) { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); touch.current = null; } }}
            >
              {missingPhoto ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-arena px-6 text-center text-bordo" role="status">
                  <p className="text-sm font-medium">Foto de {activeColor} pendiente</p>
                  <p className="max-w-xs text-xs text-beige">Todavía no hay una foto disponible de este color.</p>
                </div>
              ) : (
              <button
                type="button"
                onClick={() => setNativePhoto(photos[i])}
                aria-label={`Ampliar ${product.name}, foto ${i + 1}`}
                className="absolute inset-0 cursor-zoom-in touch-pan-x"
              >
                <ProductImage src={photos[i]} alt={`${product.name} en ${activeColor}${combo ? " con Mangas Lux" : ""}, foto ${i + 1}`} sizes={PHOTO_SIZES} className="!object-contain" fullQuality galleryPreview nextSrc={nextGalleryPhoto(photos, i, true)} key={photos[i]} />
              </button>
              )}
              {photos.length > 1 && (
                <>
                  <button aria-label="Foto anterior" onClick={(event) => { event.stopPropagation(); go(-1); }} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-bordo shadow backdrop-blur hover:bg-white">‹</button>
                  <button aria-label="Foto siguiente" onClick={(event) => { event.stopPropagation(); go(1); }} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-bordo shadow backdrop-blur hover:bg-white">›</button>
                  <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
                    {photos.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-1.5 bg-white/60"}`} />)}
                  </div>
                </>
              )}
            </div>
            {photos.length > 1 && (
              <div className="mt-3 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain no-scrollbar">
                {photos.map((src, k) => (
                  <button key={src} onClick={() => setIdx(k)} aria-label={`Ver foto ${k + 1}`} aria-current={k === i} className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${k === i ? "border-bordo" : "border-transparent opacity-70 hover:opacity-100"}`}>
                    <ProductImage src={src} alt="" sizes="64px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 md:pt-4">
            <p className="font-display break-words text-3xl leading-none sm:text-4xl text-bordo md:text-5xl">{product.name}</p>
            <p className="mt-2 text-beige">{product.tagline}</p>
            <p className="mt-4 text-2xl font-semibold text-bordo">{colones(total)}</p>

            <p className="label mt-7">Color: <span className="font-medium normal-case tracking-normal text-beige">{activeColor}</span></p>
            <div className="flex flex-wrap gap-3">
              {colors.map(([name, hex]) => (
                <button key={name} onClick={() => { setColor(name); setSize(null); setWithBolero(false); reset(); }} aria-label={name} aria-pressed={activeColor === name} title={name}
                  className={`h-11 w-11 rounded-full border-2 p-[3px] transition ${activeColor === name ? "border-bordo" : "border-transparent hover:border-linea"}`}>
                  <span className="block h-full w-full rounded-full ring-1 ring-linea" style={{ background: hex }} />
                </button>
              ))}
            </div>

            {canBolero && (
              <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-xl border border-linea bg-white/60 p-3 text-sm text-bordo">
                <input type="checkbox" checked={withBolero} onChange={(e) => { setWithBolero(e.target.checked); setIdx(0); setMsg(null); }} className="h-4 w-4 accent-[#39000f]" />
                <span>Sumar <strong>{bolero!.name}</strong> <span className="text-beige">(+{colones(bolero!.price)})</span></span>
              </label>
            )}

            <p className="label mt-7">Talla</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((v) => {
                const out = v.stock <= 0 && !v.preorder;
                return (
                  <button key={v.id} disabled={out} onClick={() => { setSize(v.size); setMsg(null); }} aria-pressed={size === v.size}
                    className={`relative h-11 min-w-[3rem] px-4 rounded-full border border-bordo bg-bordo text-sm font-semibold text-white transition-[transform,box-shadow,opacity] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bordo focus-visible:ring-offset-2 ${size === v.size ? "z-10 scale-110 ring-4 ring-bordo/25 ring-offset-2 ring-offset-crema shadow-md" : "enabled:hover:scale-105"} ${out ? "cursor-not-allowed opacity-40 line-through" : ""}`}>
                    {v.size}
                  </button>
                );
              })}
            </div>

            <button type="button" onClick={addToCart} className="btn btn-primary mt-7 w-full">{combo ? "Agregar el look al carrito" : "Agregar al carrito"}</button>
            {msg && <p role="status" className="mt-3 text-sm text-bordo">{msg}</p>}
            <Link href={`/producto/${product.slug}`} className="mt-4 inline-block text-xs uppercase tracking-[0.16em] text-beige underline-offset-4 hover:text-bordo hover:underline">Ver detalles de la prenda →</Link>
          </div>
        </div>}
      </div>
    </div>
  );
}

