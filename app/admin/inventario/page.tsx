"use client";

import { useMemo, useState } from "react";
import { Card, Empty, PageHeader } from "@/components/admin";
import { IconMinus, IconPlus } from "@/components/ui";
import { totalStock } from "@/lib/data/stock";
import { formatDate } from "@/lib/format";
import { useData, useRepoQuery } from "@/lib/state/data";
import type { Product, StockMovement } from "@/lib/types";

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
          {list.map((p) => <ProductStock key={p.id} p={p} onAdjust={(v, d) => repo.adjustStock(p.id, v, d, reason)} />)}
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

function ProductStock({ p, onAdjust }: { p: Product; onAdjust: (variantId: string, delta: number) => void }) {
  const colors = Array.from(new Set(p.variants.map((v) => v.color)));
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-semibold text-bordo">{p.name}</h2>
        <span className="text-xs text-beige">{totalStock(p)} uds · alerta ≤ {p.lowStockThreshold}</span>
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
                    <div key={v.id} className={`rounded-xl border p-2 text-center ${tone}`}>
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
