"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Card, Empty, PageHeader, StatusBadge, STATUS_LABEL } from "@/components/admin";
import { IconClose, IconPlus, IconPrint, IconWhatsApp } from "@/components/ui";
import { StockError } from "@/lib/data/repository";
import { colones, formatDate } from "@/lib/format";
import { useData, useRepoQuery } from "@/lib/state/data";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";
import { customerTemplate, DELIVERY_LABEL, PAYMENT_LABEL, whatsappUrl } from "@/lib/whatsapp";
import { NewSale } from "./NewSale";

function Orders() {
  const { repo } = useData();
  const { data: orders, loading } = useRepoQuery((r) => r.listOrders(), [] as Order[]);
  const params = useSearchParams();
  const [filter, setFilter] = useState<OrderStatus | "todos">("todos");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(params.get("id"));
  const [newSale, setNewSale] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (filter === "todos" || o.status === filter) &&
        (!s || o.code.toLowerCase().includes(s) || o.customer.name.toLowerCase().includes(s) || o.customer.phone.includes(s)),
    );
  }, [orders, filter, q]);

  const current = orders.find((o) => o.id === selected) ?? null;
  const counts = (s: OrderStatus) => orders.filter((o) => o.status === s).length;

  return (
    <>
      <PageHeader title="Pedidos" subtitle={`${orders.length} en total`} actions={<button className="btn btn-primary btn-sm" onClick={() => setNewSale(true)}><IconPlus width={16} height={16} /> Nueva venta</button>} />
      {flash && <p role="status" className="mb-4 rounded-xl bg-ok/10 p-3 text-sm text-ok">{flash}</p>}
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {[{ id: "todos", label: "Todos", n: orders.length }, ...ORDER_STATUSES.map((s) => ({ ...s, n: counts(s.id) }))].map((t) => (
          <button key={t.id} onClick={() => setFilter(t.id as never)} aria-pressed={filter === t.id} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition ${filter === t.id ? "border-bordo bg-bordo text-white" : "border-linea bg-papel text-bordo"}`}>
            {t.label} <span className="opacity-60">{t.n}</span>
          </button>
        ))}
      </div>
      <input className="field mb-4" type="search" placeholder="Buscar por código, nombre o teléfono…" value={q} onChange={(e) => setQ(e.target.value)} />

      {loading ? null : list.length === 0 ? (
        <Empty>{orders.length === 0 ? "Aún no hay pedidos. Cuando una clienta envíe su carrito por WhatsApp aparecerá aquí." : "No hay pedidos con ese filtro."}</Empty>
      ) : (
        <ul className="space-y-2.5">
          {list.map((o) => (
            <li key={o.id}>
              <button onClick={() => setSelected(o.id)} className="flex w-full items-center gap-3 rounded-2xl border border-linea bg-papel p-4 text-left transition hover:border-bordo/40">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-bordo">{o.code} <span className="font-normal text-beige">· {o.customer.name}</span>{o.source === "manual" && <span className="ml-2 rounded-full bg-arena px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-bordo">Venta manual</span>}</p>
                  <p className="mt-0.5 truncate text-xs text-beige">{formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} prendas · {PAYMENT_LABEL[o.payment]}{o.channel ? ` · ${o.channel}` : ""}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="font-semibold text-bordo">{colones(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {newSale && <NewSale onClose={() => setNewSale(false)} onDone={(code) => { setNewSale(false); setFlash(`Venta ${code} registrada. El stock ya se descontó.`); setTimeout(() => setFlash(null), 6000); }} />}

      {current && <OrderDetail order={current} onClose={() => setSelected(null)} onChange={async (s) => {
        try { await repo.updateOrderStatus(current.id, s); } catch (e) { alert(e instanceof StockError ? e.message : "No se pudo actualizar."); }
      }} onNote={(n) => repo.saveOrderNote(current.id, n)} />}
    </>
  );
}

function OrderDetail({ order, onClose, onChange, onNote }: { order: Order; onClose: () => void; onChange: (s: OrderStatus) => void; onNote: (n: string) => void }) {
  const { settings } = useData();
  const [note, setNote] = useState(order.internalNote ?? "");
  useEffect(() => setNote(order.internalNote ?? ""), [order.id, order.internalNote]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  const canceled = order.status === "cancelado";
  const wa = (kind: Parameters<typeof customerTemplate>[1]) => whatsappUrl(order.customer.phone, customerTemplate(order, kind));

  const print = () => {
    const w = window.open("", "_blank", "width=420,height=640");
    if (!w) return;
    const rows = order.items.map((i) => `<tr><td>${i.qty}×</td><td>${esc(i.name)} — ${esc(i.color)} ${i.size}</td></tr>`).join("");
    w.document.write(`<html><head><title>${order.code}</title><style>body{font-family:Arial,sans-serif;padding:20px;font-size:13px}h1{font-size:20px;margin:0 0 4px}hr{border:0;border-top:1px dashed #999;margin:12px 0}td{padding:2px 6px 2px 0;vertical-align:top}</style></head><body>
    <h1>AMOLÍ · ${order.code}</h1><div>${formatDate(order.createdAt)}</div><hr>
    <strong>${esc(order.customer.name)}</strong><br>Tel: ${esc(order.customer.phone)}<br>
    ${order.delivery === "retiro" ? "Retiro en punto aliado" : `${esc(order.customer.address)}<br>${esc(order.customer.canton)}, ${esc(order.customer.province)}`}
    ${order.customer.notes ? `<br><em>${esc(order.customer.notes)}</em>` : ""}<hr>
    <table>${rows}</table><hr>
    <strong>Total: ${colones(order.total)}</strong> (${PAYMENT_LABEL[order.payment]})<br><br>¡Gracias por elegir AMOLÍ! ✨
    <script>window.onload=()=>{window.print()}<\/script></body></html>`);
    w.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Pedido ${order.code}`}>
      <div className="fade absolute inset-0 bg-tinta/50" onClick={onClose} />
      <div className="slide-in relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-crema shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-linea bg-crema px-5 py-4">
          <div>
            <h2 className="font-display text-3xl text-bordo">{order.code}</h2>
            <p className="text-xs text-beige">{formatDate(order.createdAt)}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="-mr-2 p-2 text-bordo"><IconClose /></button>
        </div>

        <div className="space-y-4 p-5">
          <Card title="Estado">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={order.status} />
              <select className="field !min-h-11 !w-auto flex-1" value={order.status} disabled={canceled} aria-label="Cambiar estado" onChange={(e) => {
                const s = e.target.value as OrderStatus;
                if (s === "cancelado" && !confirm("¿Cancelar el pedido? Se repondrá el stock reservado.")) return;
                onChange(s);
              }}>
                {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            {canceled && <p className="mt-2 text-xs text-beige">Pedido cancelado; el stock ya fue repuesto.</p>}
          </Card>

          <Card title="Clienta">
            <p className="font-medium text-bordo">{order.customer.name}</p>
            <p className="text-sm text-beige">{order.customer.phone}</p>
            {order.source === "manual" ? <p className="mt-2 text-sm text-bordo">Venta manual{order.channel ? ` · ${order.channel}` : ""}</p> : <p className="mt-2 text-sm text-bordo">{DELIVERY_LABEL[order.delivery]}</p>}
            {order.source !== "manual" && order.delivery !== "retiro" && <p className="text-sm text-beige">{order.customer.address}, {order.customer.canton}, {order.customer.province}</p>}
            {order.customer.notes && <p className="mt-2 rounded-lg bg-arena/50 p-2 text-sm italic text-bordo">“{order.customer.notes}”</p>}
            <p className="mt-2 text-sm text-beige">Pago: <span className="text-bordo">{PAYMENT_LABEL[order.payment]}</span></p>
            {order.customer.phone.trim() && <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-wa btn-sm" target="_blank" rel="noopener noreferrer" href={wa("confirmar")}><IconWhatsApp width={16} height={16} /> Confirmar</a>
              <a className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer" href={wa("pago")}>Datos de pago</a>
              <a className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer" href={wa("enviado")}>Avisar envío</a>
            </div>}
            {order.payment === "sinpe" && <p className="mt-3 text-xs text-beige">Tu SINPE configurado: {settings.sinpeNumber} ({settings.sinpeName})</p>}
          </Card>

          <Card title="Productos">
            <ul className="divide-y divide-linea text-sm">
              {order.items.map((i) => (
                <li key={i.variantId} className="flex justify-between gap-3 py-2.5">
                  <span className="text-bordo">{i.qty} × {i.name} <span className="text-beige">· {i.color} · {i.size}</span></span>
                  <span>{colones(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-linea pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-beige">Subtotal</dt><dd>{colones(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-beige">Envío</dt><dd>{order.shipping ? colones(order.shipping) : "Gratis"}</dd></div>
              <div className="flex justify-between text-base font-semibold text-bordo"><dt>Total</dt><dd>{colones(order.total)}</dd></div>
            </dl>
          </Card>

          <Card title="Nota interna">
            <textarea className="field" rows={3} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (order.internalNote ?? "") && onNote(note)} placeholder="Solo tú la ves…" />
          </Card>

          <button onClick={print} className="btn btn-outline w-full"><IconPrint width={18} height={18} /> Imprimir etiqueta</button>
          <p className="text-center text-[0.7rem] text-beige">Estado actual: {STATUS_LABEL[order.status]}</p>
        </div>
      </div>
    </div>
  );
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export default function OrdersPage() {
  return <Suspense fallback={null}><Orders /></Suspense>;
}
