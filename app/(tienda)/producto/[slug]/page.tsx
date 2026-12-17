"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { availability, ProductCard } from "@/components/ProductCard";
import { SetConfigurator } from "@/components/SetConfigurator";
import { nextGalleryPhoto } from "@/lib/photo-prefetch";
import { ProductImage } from "@/components/ProductImage";
import { NativePhotoViewer } from "@/components/NativePhotoViewer";
import { SizeGuideModal } from "@/components/SizeGuide";
import { IconRuler, IconSwap, IconTruck, IconWhatsApp } from "@/components/ui";
import { colones } from "@/lib/format";
import { useCart } from "@/lib/state/cart";
import { CatalogLoadError, useData } from "@/lib/state/data";
import { ALL_SIZES, CATEGORIES, type Size } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, settings, loading, repo, error } = useData();
  const { add, lines } = useCart();
  const product = products.find((p) => p.slug === slug);

  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [showError, setShowError] = useState(false);
  const [guide, setGuide] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [nativePhoto, setNativePhoto] = useState<string|null>(null);
  const sizeRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) void repo.track("view_product", product.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  const colors = useMemo(
    () => (product ? Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()).filter(([name]) => !(product.id === "p4" && name === "Dusty pink" && !product.colorImages?.[name]?.length)) : []),
    [product],
  );
  const activeColor = colors.find(([name]) => name === color)?.[0] ?? colors[0]?.[0] ?? null;

  const sizes = useMemo(() => {
    if (!product || !activeColor) return [];
    const inColor = product.variants.filter((v) => v.color === activeColor);
    return ALL_SIZES.map((s) => inColor.find((v) => v.size === s)).filter(Boolean) as typeof inColor;
  }, [product, activeColor]);

  const variant = sizes.find((v) => v.size === size) ?? null;
  const colorGallery = activeColor ? product?.colorImages?.[activeColor] : undefined;
  const missingColorPhoto = colorGallery?.length === 0;
  const gallery = missingColorPhoto
    ? [`ph:${colors.find(([name]) => name === activeColor)?.[1] ?? "#eeeeee"}`]
    : colorGallery ?? product?.images ?? [];

  useEffect(() => {
    // Si al cambiar de color la talla ya no existe/está agotada, la limpiamos.
    if (size && !sizes.find((v) => v.size === size && (v.stock > 0 || v.preorder))) setSize(null);
  }, [sizes, size]);

  const related = useMemo(() => {
    if (!product) return [];
    const complement: Record<string, string[]> = {
      leggings: ["tops", "sets"],
      tops: ["leggings", "shorts"],
      shorts: ["tops"],
      sets: ["enterizos", "leggings"],
      enterizos: ["sets", "tops"],
      accesorios: ["enterizos", "sets", "tops"],
    };
    const preferred = complement[product.category] ?? [];
    return products
      .filter((p) => p.active && p.id !== product.id)
      .sort((a, b) => Number(preferred.includes(b.category)) - Number(preferred.includes(a.category)) || Number(b.featured) - Number(a.featured))
      .slice(0, 4);
  }, [products, product]);

  if (error && loading) return <div className="mx-auto max-w-7xl px-6 py-20"><CatalogLoadError /></div>;
  if (loading) {
    return <div className="mx-auto max-w-7xl px-6 py-20"><div className="aspect-[4/5] max-w-lg animate-pulse rounded-2xl bg-arena" /></div>;
  }
  if (!product || !product.active) {
    return (
      <div className="mx-auto max-w-xl px-6 py-32 text-center">
        <p className="font-display text-5xl text-bordo">Esta pieza no existe</p>
        <Link href="/tienda" className="btn btn-primary mt-8">Volver a la tienda</Link>
      </div>
    );
  }

  if (product.setConfig) return <div className="mx-auto max-w-5xl px-4 py-8 md:px-8">
    <nav className="mb-6 text-xs uppercase tracking-widest text-beige"><Link href="/tienda">Tienda</Link> · <Link href="/tienda?cat=sets">Sets</Link></nav>
    <h1 className="font-display text-4xl text-bordo md:text-5xl">{product.name}</h1>
    <p className="mb-6 mt-2 text-beige">{product.description || product.tagline}</p>
    <SetConfigurator key={product.id} product={product} products={products}/>
  </div>;
  const status = availability(product);
  const catLabel = CATEGORIES.find((c) => c.id === product.category)?.label;
  const inCart = variant ? lines.find((l) => l.variantId === variant.id)?.qty ?? 0 : 0;
  const canAdd = !!variant && (variant.preorder || variant.stock - inCart > 0);

  const handleAdd = () => {
    if (!variant) {
      setShowError(true);
      sizeRef.current?.scrollIntoView({ behavior: "instant", block: "center" });
      return;
    }
    if (!canAdd) return;
    add(product, variant, 1);
  };

  const onScroll = () => {
    const el = galleryRef.current;
    if (el && el.clientWidth > 0) setImgIdx(Math.max(0, Math.min(gallery.length - 1, Math.round(el.scrollLeft / el.clientWidth))));
  };

  const askUrl = whatsappUrl(settings.whatsappNumber, `Hola AMOLÍ 💛, tengo una consulta sobre ${product.name}.`);
  const btnLabel = !variant ? "Elige tu talla" : !canAdd ? (variant.stock === 0 ? "Agotada" : "Ya tienes el máximo en el carrito") : variant.stock === 0 && variant.preorder ? "Pre-ordenar" : "Agregar al carrito";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 md:px-8 md:pb-8 md:pt-10">
      <nav className="mb-6 px-2 text-[0.72rem] uppercase tracking-[0.16em] text-beige" aria-label="Ruta">
        <Link href="/tienda" className="hover:text-bordo">Tienda</Link> ·{" "}
        <Link href={`/tienda?cat=${product.category}`} className="hover:text-bordo">{catLabel}</Link> ·{" "}
        <span className="text-bordo">{product.name}</span>
      </nav>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
        {/* GALERÍA */}
        <div className="mx-auto w-[calc(min(64svh,620px)*2/3)] max-w-full min-w-0 self-start md:mx-0 md:w-[calc(min(68svh,680px)*2/3)]">
          <div className="relative min-w-0 flex-1">
            {gallery[imgIdx] && !gallery[imgIdx].startsWith("ph:") && (
              <div className="mb-3 hidden justify-end md:flex">
                <button type="button" onClick={() => setNativePhoto(gallery[imgIdx])} className="btn btn-outline btn-sm min-h-10">Zoom</button>
              </div>
            )}
            {/* Preserve the original pixels while fitting the complete garment inside the viewport. */}
            <div key={`${product.id}:${activeColor}`} ref={galleryRef} onScroll={onScroll} className="no-scrollbar flex h-[min(64svh,620px)] snap-x snap-mandatory overflow-x-auto rounded-2xl bg-arena md:h-[min(68svh,680px)]">
              {gallery.map((src, i) => (
                <div key={i} className="relative h-full w-full shrink-0 snap-center">
                  {i === imgIdx ? (
                    <ProductImage src={src} alt={`${product.name} — foto ${i + 1}`} sizes="(min-width: 1280px) 620px, (min-width: 768px) 54vw, 100vw" className="!object-contain" fullQuality galleryPreview priority nextSrc={nextGalleryPhoto(gallery, i)} />
                  ) : (
                    <div className="absolute inset-0 bg-arena" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
            {missingColorPhoto && <p className="mt-3 text-sm text-beige">Foto de este color no disponible todavía.</p>}
          {gallery.length > 1 && (
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden">
                {gallery.map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all ${imgIdx === i ? "w-6 bg-bordo" : "w-1.5 bg-bordo/35"}`} />
                ))}
              </div>
            )}
            {gallery[imgIdx] && !gallery[imgIdx].startsWith("ph:") && <button type="button" onClick={()=>setNativePhoto(gallery[imgIdx])} className="absolute right-3 top-3 z-10 rounded-full bg-white px-3 py-2 text-xs font-semibold text-bordo shadow md:hidden">Zoom</button>}
            {nativePhoto && <NativePhotoViewer src={nativePhoto} alt={product.name} onClose={()=>setNativePhoto(null)}/>}
            {product.isNew && <span className="absolute left-4 top-4 rounded-full bg-bordo px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white">Nuevo</span>}
          </div>
          {gallery.length > 1 && (
          <div className="mt-3 grid max-h-44 grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2 overflow-y-auto overscroll-contain p-1 md:max-h-52" aria-label="Miniaturas">
            {gallery.map((src, i) => (
              <button key={i} onClick={() => { setImgIdx(i); galleryRef.current?.scrollTo({ left: i * galleryRef.current.clientWidth, behavior: "instant" }); }} aria-label={`Foto ${i + 1}`} aria-current={imgIdx === i} className={`relative aspect-[4/5] w-full overflow-hidden rounded-lg border-2 transition ${imgIdx === i ? "border-bordo" : "border-transparent opacity-70 hover:opacity-100"}`}>
                <ProductImage src={src} alt="" sizes="80px" />
              </button>
            ))}
          </div>
          )}
        </div>

        {/* INFO */}
        <div className="px-2 md:px-0 md:pt-2">
          <p className="eyebrow">{catLabel}</p>
          <h1 className="font-display mt-2 break-words text-4xl leading-none text-bordo md:text-6xl">{product.name}</h1>
          <p className="mt-2 text-beige">{product.tagline}</p>
          <p className="mt-5 text-2xl">
            <span className="font-semibold text-bordo">{colones(product.price)}</span>
            {product.compareAt && <span className="ml-3 text-base text-beige line-through">{colones(product.compareAt)}</span>}
          </p>

          {/* Color */}
          <div className="mt-7">
            <p className="label">Color: <span className="font-medium normal-case tracking-normal text-beige">{activeColor}</span></p>
            <div className="flex flex-wrap gap-3">
              {colors.map(([name, hex]) => (
                <button key={name} onClick={() => { setColor(name); setImgIdx(0); setNativePhoto(null); galleryRef.current?.scrollTo({ left: 0, behavior: "instant" }); }} aria-label={name} aria-pressed={activeColor === name} title={name} className={`h-11 w-11 rounded-full border-2 p-[3px] transition ${activeColor === name ? "border-bordo" : "border-transparent hover:border-linea"}`}>
                  <span className="block h-full w-full rounded-full ring-1 ring-linea" style={{ background: hex }} />
                </button>
              ))}
            </div>
          </div>

          {/* Talla */}
          <div className="mt-6" ref={sizeRef}>
            <div className="flex items-center justify-between">
              <p className="label !mb-0">Talla</p>
              <button onClick={() => setGuide(true)} className="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-oro-oscuro underline underline-offset-4">
                <IconRuler width={16} height={16} /> Guía de tallas
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5" role="group" aria-label="Tallas">
              {sizes.map((v) => {
                const out = v.stock === 0 && !v.preorder;
                return (
                  <button
                    key={v.id}
                    disabled={out}
                    onClick={() => { setSize(v.size); setShowError(false); }}
                    aria-pressed={size === v.size}
                    aria-label={`Talla ${v.size}${out ? ", agotada" : ""}`}
                    className={`relative h-12 min-w-14 px-4 rounded-full border border-bordo bg-bordo text-sm font-semibold text-white transition-[transform,box-shadow,opacity] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bordo focus-visible:ring-offset-2 ${size === v.size ? "z-10 scale-110 ring-4 ring-bordo/25 ring-offset-2 ring-offset-crema shadow-md" : "enabled:hover:scale-105"} ${out ? "cursor-not-allowed opacity-40 line-through" : ""}`}
                  >
                    <span className={out ? "line-through" : ""}>{v.size}</span>
                  </button>
                );
              })}
            </div>
            <p className={`mt-3 min-h-5 text-[0.8rem] ${showError ? "font-medium text-error" : variant && variant.stock > 0 && variant.stock <= 3 ? "text-alerta" : "text-beige"}`} aria-live="polite">
              {showError
                ? "Por favor elige tu talla para continuar."
                : variant
                  ? variant.stock === 0 && variant.preorder
                    ? "Pre-orden: te avisamos cuando llegue."
                    : variant.stock <= 3
                      ? `¡Últimas ${variant.stock} unidades en tu talla!`
                      : "Disponible ✓"
                  : status === "agotado"
                    ? "Por ahora está agotada."
                    : ""}
            </p>
          </div>

          <button onClick={handleAdd} disabled={!!variant && !canAdd} className="btn btn-primary mt-3 hidden w-full !min-h-14 md:flex">
            {btnLabel}
          </button>
          <a href={askUrl} target="_blank" rel="noopener noreferrer" className="mt-3 hidden items-center justify-center gap-2 text-[0.8rem] font-medium text-bordo underline-offset-4 hover:underline md:flex">
            <IconWhatsApp width={18} height={18} /> ¿Dudas con esta pieza? Escríbenos
          </a>

          <ul className="mt-7 space-y-3 rounded-2xl bg-arena/50 p-5 text-sm text-bordo">
            <li className="flex items-center gap-3"><IconTruck width={20} height={20} className="text-oro-oscuro" /> Envíos a todo el país</li>
            <li className="flex items-center gap-3"><IconSwap width={20} height={20} className="text-oro-oscuro" /> Primer cambio de talla gratis (7 días)</li>
          </ul>

          <div className="mt-8 divide-y divide-linea border-y border-linea">
            <Acc title="Descripción" open>
              <p>{product.description}</p>
            </Acc>
            <Acc title="Detalles">
              <ul className="list-disc space-y-1.5 pl-5">{product.details.map((d) => <li key={d}>{d}</li>)}</ul>
            </Acc>
            <Acc title="Tela y cuidado">
              <p>{product.fabric}</p>
              <p className="mt-2">Lavar a mano o en ciclo delicado con agua fría, del revés. No usar suavizante ni secadora para que la tela y el logo duren más.</p>
            </Acc>
            <Acc title="Envíos y cambios">
              <p>{settings.returnPolicy}</p>
              <Link href="/envios-y-cambios" className="mt-2 inline-block underline underline-offset-4">Ver detalles</Link>
            </Acc>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display text-center text-4xl text-bordo md:text-5xl">Completa tu look</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Barra fija móvil */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-crema/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="min-w-0">
            <p className="truncate text-[0.72rem] text-beige">{product.name}</p>
            <p className="font-semibold text-bordo">{colones(product.price)}</p>
          </div>
          <button onClick={handleAdd} disabled={!!variant && !canAdd} className="btn btn-primary ml-auto min-w-0 flex-1 !px-2 sm:!px-4">
            {btnLabel}
          </button>
        </div>
      </div>

      <SizeGuideModal open={guide} onClose={() => setGuide(false)} />
    </div>
  );
}

function Acc({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-bordo">
        {title}
        <span className="text-xl font-light transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="mt-3 text-sm leading-relaxed text-beige">{children}</div>
    </details>
  );
}

