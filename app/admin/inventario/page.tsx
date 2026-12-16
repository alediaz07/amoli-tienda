"use client";

import { useMemo, useState } from "react";
import { Card, Empty, PageHeader } from "@/components/admin";
import { IconClose, IconMinus, IconPlus } from "@/components/ui";
import { totalStock } from "@/lib/data/stock";
import { formatDate } from "@/lib/format";
import { useData, useRepoQuery } from "@/lib/state/data";
import { ALL_SIZES, type Product, type Size, type StockMovement, type Variant } from "@/lib/types";

const REASONS = ["Ingreso de mercadería", "Ajuste manual", "Venta presencial / feria", "Merma o daño", "Conteo físico"];

export default function Inventory() {
  const { products, repo } = useData();
  const { data: moves } = useRepoQuery((r) => r.listMovements(), [] as StockMovement[]);
  const [filter, setFilter] = useState<"todo" | "bajo" | "agotado">("todo");
  const [q, setQ] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [showMoves, setShowMoves] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => {
      if (p.setConfig && !p.variants.some(v => v.stock > 0 || v.preorder)) return false;
      if (s && !p.name.toLowerCase().includes(s)) return false;
      if (filter === "agotado") return p.variants.some((v) => v.stock === 0 && !v.preorder);
      if (filter === "bajo") return p.variants.some((v) => v.stock > 0 && v.stock <= p.lowStockThreshold);
      return true;
    });
  }, [products, filter, q]);

  const totalUnits = products.reduce((s, p) => s + totalStock(p), 0);
  const nameOf = (m: StockMovement) => {
    const p = products.find((x) => x.id === m.productId);
    const v = p?.variants.find((x) => x.id === m.variantId);
    return p ? `${p.name} · ${v?.color ?? ""} ${v?.size ?? ""}` : "(eliminado)";
  };

  return (
    <>
      <PageHeader title="Inventario" subtitle={`${totalUnits} unidades en ${products.length} productos`} />

      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <input className="field" type="search" placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field md:!w-56" value={filter} onChange={(e) => setFilter(e.target.value as never)} aria-label="Filtrar">
          <option value="todo">Todo</option>
          <option value="bajo">Stock bajo</option>
          <option value="agotado">Con agotadas</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-bordo">
          <span className="whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-beige">Motivo</span>
          <select className="field md:!w-56" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
      </div>

      {list.length === 0 ? <Empty>No hay productos con ese filtro.</Empty> : (
        <div className="space-y-4">
          {list.map((p) => <ProductStock key={p.id} p={p} onAdjust={(v, d) => repo.adjustStock(p.id, v, d, reason)} onSave={(np) => repo.saveProduct(np)} />)}
        </div>
      )}

      <Card className="mt-6" title="Historial de movimientos" action={<button className="text-xs font-medium text-oro-oscuro underline underline-offset-4" onClick={() => setShowMoves((s) => !s)}>{showMoves ? "Ocultar" : "Mostrar"}</button>}>
        {showMoves && (moves.length === 0 ? <Empty>Sin movimientos todavía.</Empty> : (
          <ul className="max-h-80 divide-y divide-linea overflow-y-auto text-sm">
            {moves.slice(0, 60).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0"><p className="truncate text-bordo">{nameOf(m)}</p><p className="text-xs text-beige">{m.reason} · {formatDate(m.ts)}</p></div>
                <span className={`font-semibold ${m.delta > 0 ? "text-ok" : "text-error"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
              </li>
            ))}
          </ul>
        ))}
      </Card>
    </>
  );
}

function ProductStock({ p, onAdjust, onSave }: { p: Product; onAdjust: (variantId: string, delta: number) => void; onSave: (p: Product) => Promise<void> | void }) {
  const colors = Array.from(new Set(p.variants.map((v) => v.color)));
  const sizes = ALL_SIZES.filter((s) => p.variants.some((v) => v.size === s));
  const missing = ALL_SIZES.filter((s) => !sizes.includes(s));
  const code = p.name.normalize("NFD").replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase() || "PRD";

  /** Quita una talla de todos los colores de la prenda. */
  const removeSize = async (s: Size) => {
    if (sizes.length <= 1) return alert("La prenda necesita al menos una talla.");
    const units = p.variants.filter((v) => v.size === s).reduce((a, v) => a + v.stock, 0);
    if (!confirm(`¿Quitar la talla ${s} de «${p.name}» en todos los colores?${units ? ` Se perderán ${units} unidades registradas.` : ""}`)) return;
    await onSave({ ...p, variants: p.variants.filter((v) => v.size !== s) });
  };
  /** Agrega una talla a todos los colores, con 0 unidades. */
  const addSize = async (s: Size) => {
    const adds: Variant[] = colors.map((c) => {
      const ref = p.variants.find((v) => v.color === c)!;
      return { id: `${p.id}-${c}-${s}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-"), size: s, color: c, colorHex: ref.colorHex, sku: `AM-${code}-${c.slice(0, 3).toUpperCase()}-${s}`, stock: 0, preorder: false };
    });
    await onSave({ ...p, variants: [...p.variants, ...adds].sort((a, b) => ALL_SIZES.indexOf(a.size) - ALL_SIZES.indexOf(b.size)) });
  };
  /** Quita una sola combinación color + talla. */
  const removeVariant = async (v: Variant) => {
    if (p.variants.length <= 1) return alert("La prenda necesita al menos una variante.");
    if (!confirm(`¿Quitar ${v.color} · ${v.size} de «${p.name}»?${v.stock ? ` Se perderán ${v.stock} unidades registradas.` : ""}`)) return;
    await onSave({ ...p, variants: p.variants.filter((x) => x.id !== v.id) });
  };
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-semibold text-bordo">{p.name}</h2>
        <span className="text-xs text-beige">{totalStock(p)} uds · alerta ≤ {p.lowStockThreshold}</span>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-linea pb-3">
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-beige">Tallas de esta prenda</span>
        {sizes.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-full border border-linea bg-crema py-1 pl-3 pr-1 text-xs font-semibold text-bordo">
            {s}
            <button type="button" aria-label={`Quitar talla ${s} de ${p.name}`} title={`Quitar talla ${s}`} onClick={() => void removeSize(s)} className="flex h-5 w-5 items-center justify-center rounded-full text-beige hover:bg-error/10 hover:text-error"><IconClose width={12} height={12} /></button>
          </span>
        ))}
        {missing.length > 0 && (
          <select aria-label={`Agregar talla a ${p.name}`} className="field !min-h-8 !w-auto !py-0.5 !text-xs" value="" onChange={(e) => { if (e.target.value) void addSize(e.target.value as Size); }}>
            <option value="">+ Agregar talla</option>
            {missing.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>
      <div className="space-y-4">
        {colors.map((c) => {
          const vs = p.variants.filter((v) => v.color === c);
          return (
            <div key={c}>
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-beige">
                <span className="h-3.5 w-3.5 rounded-full ring-1 ring-linea" style={{ background: vs[0].colorHex }} /> {c}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                {vs.map((v) => {
                  const tone = v.stock === 0 ? "border-error/40 bg-error/5" : v.stock <= p.lowStockThreshold ? "border-alerta/40 bg-alerta/5" : "border-linea bg-crema";
                  return (
                    <div key={v.id} className={`relative rounded-xl border p-2 text-center ${tone}`}>
                      <button type="button" aria-label={`Quitar ${c} ${v.size} de ${p.name}`} title="Quitar solo esta talla en este color" onClick={() => void removeVariant(v)} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full text-beige/70 hover:bg-white hover:text-error"><IconClose width={11} height={11} /></button>
                      <p className="text-xs font-semibold text-bordo">{v.size}{v.preorder && <span className="ml-1 text-[0.6rem] text-oro-oscuro">PRE</span>}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <button aria-label={`Restar ${p.name} ${c} ${v.size}`} disabled={v.stock === 0} onClick={() => onAdjust(v.id, -1)} className="flex h-8 w-8 items-center justify-center rounded-full text-bordo hover:bg-white disabled:opacity-30"><IconMinus width={16} height={16} /></button>
                        <span className="text-lg font-semibold text-bordo" aria-live="polite">{v.stock}</span>
                        <button aria-label={`Sumar ${p.name} ${c} ${v.size}`} onClick={() => onAdjust(v.id, 1)} className="flex h-8 w-8 items-center justify-center rounded-full text-bordo hover:bg-white"><IconPlus width={16} height={16} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

