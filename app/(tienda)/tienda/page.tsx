"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { availability, ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { CatalogLoadError, useData } from "@/lib/state/data";
import { catalogPrice, setHasStock } from "@/lib/sets";
import { CATEGORIES, type Size } from "@/lib/types";

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];
type Sort = "destacados" | "precio-asc" | "precio-desc" | "nuevo";

function Catalog() {
  const { products, loading, error } = useData();
  const params = useSearchParams();
  const router = useRouter();
  const cat = params.get("cat") ?? "todo";
  const [size, setSize] = useState<Size | null>(null);
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [sort, setSort] = useState<Sort>("destacados");

  const list = useMemo(() => {
    let l = products.filter((p) => p.active);
    if (cat !== "todo") l = l.filter((p) => p.category === cat);
    if (size) l = l.filter((p) => p.setConfig ? setHasStock(p, products, size) : p.variants.some((v) => v.size === size && (v.stock > 0 || v.preorder)));
    if (onlyAvail) l = l.filter((p) => availability(p, products) !== "agotado");
    const s = [...l];
    if (sort === "precio-asc") s.sort((a, b) => catalogPrice(a, products) - catalogPrice(b, products));
    else if (sort === "precio-desc") s.sort((a, b) => catalogPrice(b, products) - catalogPrice(a, products));
    else if (sort === "nuevo") s.sort((a, b) => b.createdAt - a.createdAt);
    else s.sort((a, b) => Number(b.featured) - Number(a.featured));
    return s;
  }, [products, cat, size, onlyAvail, sort]);

  const title = cat === "todo" ? "Toda la colección" : CATEGORIES.find((c) => c.id === cat)?.label ?? "Colección";
  const setCat = (c: string) => router.replace(c === "todo" ? "/tienda" : `/tienda?cat=${c}`, { scroll: false });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 pt-10 md:px-8 md:pt-16">
      <div className="text-center">
        <p className="eyebrow">Tienda</p>
        <h1 className="font-display mt-3 text-5xl text-bordo md:text-6xl">{title}</h1>
        <div className="hairline-metal mx-auto mt-5 w-24" />
      </div>

      {/* Categorías */}
      <nav className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 md:mx-0 md:justify-center md:px-0" aria-label="Categorías">
        {[{ id: "todo", label: "Todo" }, ...CATEGORIES].map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            aria-pressed={cat === c.id}
            className={`shrink-0 rounded-full border px-5 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] transition ${cat === c.id ? "border-bordo bg-bordo text-white" : "border-linea bg-papel text-bordo hover:border-bordo"}`}
          >
            {c.label}
          </button>
        ))}
      </nav>

      {/* Filtros */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-linea py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-beige">Talla</span>
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(size === s ? null : s)}
              aria-pressed={size === s}
              className={`h-10 min-w-10 rounded-full border px-3 text-sm font-medium transition ${size === s ? "border-bordo bg-bordo text-white" : "border-linea bg-papel text-bordo hover:border-bordo"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-bordo">
            <input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} className="h-4 w-4 accent-[var(--bordo)]" />
            Solo disponibles
          </label>
          <label className="flex items-center gap-2 text-sm text-bordo">
            <span className="sr-only">Ordenar</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !min-h-10 !w-auto !py-1.5 !pr-8 text-sm">
              <option value="destacados">Destacados</option>
              <option value="nuevo">Más nuevos</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
            </select>
          </label>
        </div>
      </div>

      <p className="mt-4 text-sm text-beige" aria-live="polite">{error && loading ? "No se pudo cargar" : loading ? "Cargando…" : `${list.length} ${list.length === 1 ? "producto" : "productos"}`}</p>

      <div className="mt-6">
        {error && loading ? <CatalogLoadError /> : loading ? (
          <ProductGridSkeleton n={8} />
        ) : list.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-display text-3xl text-bordo">No encontramos piezas con esos filtros</p>
            <button className="btn btn-outline mt-6" onClick={() => { setSize(null); setOnlyAvail(false); setCat("todo"); }}>
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {list.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TiendaPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-6 py-20"><ProductGridSkeleton n={8} /></div>}>
      <Catalog />
    </Suspense>
  );
}

