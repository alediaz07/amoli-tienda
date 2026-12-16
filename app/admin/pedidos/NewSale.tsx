"use client";

import { useEffect, useMemo, useState } from "react";
import { IconClose, IconPlus, IconTrash } from "@/components/ui";
import { StockError } from "@/lib/data/repository";
import { colones, money } from "@/lib/format";
import { useData } from "@/lib/state/data";
import { ORDER_STATUSES, type OrderItem, type OrderStatus, type PaymentMethod, type Product } from "@/lib/types";

const CHANNELS = ["Presencial / feria", "WhatsApp", "Instagram", "Otro"];
const PAYMENTS: { id: PaymentMethod; label: string }[] = [
  { id: "efectivo", label: "Efectivo" },
  { id: "sinpe", label: "SINPE Móvil" },
  { id: "transferencia", label: "Transferencia" },
  { id: "tarjeta", label: "Tarjeta" },
];

interface Line { key: number; productId: string; color: string; size: string; qty: number; price: string }

const localInput = (ts: number) => {
  const d = new Date(ts - new Date(ts).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
};

/** Registrar a mano una venta (feria, tienda, WhatsApp…): descuenta stock y cuenta en reportes. */
export function NewSale({ onClose, onDone }: { onClose: () => void; onDone: (code: string) => void }) {
  const { products, repo } = useData();
  const sellable = useMemo(() => products.filter((p) => !p.setConfig && p.variants.length > 0), [products]);
  const [lines, setLines] = useState<Line[]>([]);
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [payment, setPayment] = useState<PaymentMethod>("efectivo");
  const [status, setStatus] = useState<OrderStatus>("entregado");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [when, setWhen] = useState(() => localInput(Date.now()));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  const byId = (id: string) => sellable.find((p) => p.id === id);
  const newLine = (p: Product | undefined, key: number): Line => {
    const v = p?.variants.find((x) => x.stock > 0 || x.preorder) ?? p?.variants[0];
    return { key, productId: p?.id ?? "", color: v?.color ?? "", size: v?.size ?? "", qty: 1, price: p ? String(p.price) : "" };
  };

  useEffect(() => {
    if (lines.length === 0 && sellable.length > 0) setLines([newLine(sellable[0], 1)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sellable.length]);

  const patch = (key: number, f: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...f } : l)));
  const total = money(lines.reduce((s, l) => s + (parseFloat(l.price) || 0) * l.qty, 0));

  const submit = async () => {
    setErr(null);
    const items: OrderItem[] = [];
    for (const l of lines) {
      const p = byId(l.productId);
      const v = p?.variants.find((x) => x.color === l.color && x.size === l.size);
      const price = parseFloat(l.price);
      if (!p || !v) return setErr("Revisa las prendas: falta elegir color y talla.");
      if (!(price >= 0)) return setErr(`Indica el precio de «${p.name}».`);
      if (l.qty < 1) return setErr("La cantidad mínima es 1.");
      items.push({ productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price, qty: Math.floor(l.qty), image: p.images[0]?.startsWith("ph:") ? undefined : p.images[0] });
    }
    if (items.length === 0) return setErr("Agrega al menos una prenda.");
    setBusy(true);
    try {
      const date = new Date(when).getTime();
      const o = await repo.createManualSale({ items, payment, channel, status, customerName: name, customerPhone: phone, note, date: Number.isFinite(date) ? date : undefined });
      onDone(o.code);
    } catch (e) {
      setErr(e instanceof StockError ? `${e.message} Si ya la vendiste y el inventario está desactualizado, ajusta el stock en Inventario primero.` : "No se pudo registrar la venta. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Registrar venta">
      <div className="fade absolute inset-0 bg-tinta/50" onClick={onClose} />
      <div className="slide-in relative flex h-full w-full max-w-xl flex-col bg-crema shadow-2xl">
        <div className="flex items-center justify-between border-b border-linea px-5 py-4">
          <h2 className="font-display text-3xl text-bordo">Registrar venta</h2>
          <button onClick={onClose} aria-label="Cerrar" className="-mr-2 p-2 text-bordo"><IconClose /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <section>
            <p className="label">Prendas vendidas</p>
            <div className="space-y-3">
              {lines.map((l) => {
                const p = byId(l.productId);
                const colors = p ? Array.from(new Set(p.variants.map((v) => v.color))) : [];
                const sizes = p ? p.variants.filter((v) => v.color === l.color) : [];
                const v = sizes.find((x) => x.size === l.size);
                return (
                  <div key={l.key} className="rounded-xl border border-linea bg-papel p-3">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <select className="field sm:col-span-3" aria-label="Prenda" value={l.productId} onChange={(e) => {
                        const np = byId(e.target.value); const nl = newLine(np, l.key); patch(l.key, { ...nl, qty: l.qty });
                      }}>
                        {sellable.map((x) => <option key={x.id} value={x.id}>{x.name} — {colones(x.price)}</option>)}
                      </select>
                      <select className="field" aria-label="Color" value={l.color} onChange={(e) => {
                        const first = p?.variants.find((x) => x.color === e.target.value && x.stock > 0) ?? p?.variants.find((x) => x.color === e.target.value);
                        patch(l.key, { color: e.target.value, size: first?.size ?? "" });
                      }}>
                        {colors.map((c) => <option key={c}>{c}</option>)}
                      </select>
                      <select className="field" aria-label="Talla" value={l.size} onChange={(e) => patch(l.key, { size: e.target.value })}>
                        {sizes.map((x) => <option key={x.id} value={x.size}>{x.size} · {x.stock} en stock</option>)}
                      </select>
                      <input className="field" aria-label="Cantidad" type="number" min={1} step={1} value={l.qty} onChange={(e) => patch(l.key, { qty: Math.max(1, Math.floor(+e.target.value || 1)) })} />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <label className="flex flex-1 items-center gap-2 text-sm text-bordo">
                        <span className="whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-beige">Precio c/u ₡</span>
                        <input className="field" type="number" min={0} step="any" inputMode="decimal" value={l.price} onChange={(e) => patch(l.key, { price: e.target.value })} />
                      </label>
                      {v && v.stock < l.qty && !v.preorder && <span className="text-xs text-error">Stock insuficiente</span>}
                      {lines.length > 1 && <button type="button" aria-label="Quitar prenda" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="p-2 text-beige hover:text-error"><IconTrash width={18} height={18} /></button>}
                    </div>
                  </div>
                );
              })}
            </div>
            <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => setLines((ls) => [...ls, newLine(sellable[0], Math.max(0, ...ls.map((l) => l.key)) + 1)])}><IconPlus width={14} height={14} /> Otra prenda</button>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Dónde se vendió</span>
              <select className="field" value={channel} onChange={(e) => setChannel(e.target.value)}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className="label">Forma de pago</span>
              <select className="field" value={payment} onChange={(e) => setPayment(e.target.value as PaymentMethod)}>{PAYMENTS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
            <label className="block"><span className="label">Estado</span>
              <select className="field" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>{ORDER_STATUSES.filter((s) => s.id !== "cancelado").map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
            <label className="block"><span className="label">Fecha y hora</span>
              <input className="field" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
            <label className="block"><span className="label">Clienta (opcional)</span>
              <input className="field" placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="block"><span className="label">Teléfono (opcional)</span>
              <input className="field" inputMode="tel" placeholder="8888-8888" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            <label className="block sm:col-span-2"><span className="label">Nota (opcional)</span>
              <textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: descuento por feria" /></label>
          </section>

          {err && <p className="err" role="alert">{err}</p>}
        </div>

        <div className="flex items-center gap-3 border-t border-linea bg-papel px-5 py-4">
          <p className="text-sm text-beige">Total <span className="ml-1 text-xl font-semibold text-bordo">{colones(total)}</span></p>
          <button type="button" onClick={onClose} className="btn btn-outline ml-auto">Cancelar</button>
          <button type="button" onClick={submit} disabled={busy} className="btn btn-primary">{busy ? "Guardando…" : "Registrar venta"}</button>
        </div>
      </div>
    </div>
  );
}

