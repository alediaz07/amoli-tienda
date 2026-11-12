"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/admin";
import { totalStock } from "@/lib/data/stock";
import { colones, formatDate } from "@/lib/format";
import { useData, useRepoQuery } from "@/lib/state/data";

const DAY = 86400000;

export default function Dashboard() {
  const { products } = useData();
  const { data: orders } = useRepoQuery((r) => r.listOrders(), []);
  const { data: events } = useRepoQuery((r) => r.listEvents(), []);

  const m = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const valid = orders.filter((o) => o.status !== "cancelado");
    const month = valid.filter((o) => o.createdAt >= monthStart);
    const sales = month.reduce((s, o) => s + o.total, 0);
    const units = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of valid) for (const i of o.items) {
      const u = units.get(i.productId) ?? { name: i.name, qty: 0, revenue: 0 };
      u.qty += i.qty; u.revenue += i.qty * i.price;
      units.set(i.productId, u);
    }
    const days = Array.from({ length: 7 }, (_, k) => {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setTime(d.getTime() - (6 - k) * DAY);
      const total = valid.filter((o) => o.createdAt >= d.getTime() && o.createdAt < d.getTime() + DAY).reduce((s, o) => s + o.total, 0);
      return { label: new Intl.DateTimeFormat("es-CR", { weekday: "short" }).format(d), total };
    });
    const since = now.getTime() - 30 * DAY;
    const ev = events.filter((e) => e.ts >= since);
    const funnel = {
      views: ev.filter((e) => e.name === "view_product").length,
      carts: ev.filter((e) => e.name === "add_to_cart").length,
      checkouts: ev.filter((e) => e.name === "checkout_whatsapp").length,
    };
    return {
      sales,
      monthOrders: month.length,
      avg: month.length ? sales / month.length : 0,
      pending: orders.filter((o) => o.status === "pendiente").length,
      byStatus: ["pendiente", "confirmado", "pagado", "enviado", "entregado", "cancelado"].map((s) => ({ s, n: orders.filter((o) => o.status === s).length })),
      top: [...units.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      days,
      maxDay: Math.max(1, ...days.map((d) => d.total)),
      funnel,
    };
  }, [orders, events]);

  const low = products.filter((p) => p.active).flatMap((p) =>
    p.variants.filter((v) => !v.preorder && v.stock <= p.lowStockThreshold).map((v) => ({ p, v })),
  );
  const outOf = low.filter((x) => x.v.stock === 0).length;
  const inventoryUnits = products.reduce((s, p) => s + totalStock(p), 0);

  return (
    <>
      <PageHeader title="Panel" subtitle={new Intl.DateTimeFormat("es-CR", { dateStyle: "full" }).format(new Date())} />

      {m.pending > 0 && (
        <Link href="/admin/pedidos" className="mb-6 flex items-center justify-between rounded-2xl bg-bordo p-4 text-white shadow-lg">
          <span><strong>{m.pending}</strong> {m.pending === 1 ? "pedido pendiente" : "pedidos pendientes"} por confirmar</span>
          <span className="text-oro-claro">Revisar →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat label="Ventas del mes" value={colones(m.sales)} hint={`${m.monthOrders} pedidos`} />
        <Stat label="Ticket promedio" value={colones(m.avg)} />
        <Stat label="Unidades en stock" value={inventoryUnits} hint={`${products.length} productos`} />
        <Stat label="Stock bajo / agotado" value={low.length} hint={`${outOf} agotadas`} tone={low.length ? "warn" : "default"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Ventas · últimos 7 días" className="lg:col-span-2">
          <div className="flex h-44 items-end gap-2 md:gap-4" role="img" aria-label="Gráfico de ventas de los últimos 7 días">
            {m.days.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-32 w-full items-end">
                  <div className="bg-metal w-full rounded-t-lg transition-all" style={{ height: `${Math.max(3, (d.total / m.maxDay) * 100)}%`, opacity: d.total ? 1 : 0.3 }} title={colones(d.total)} />
                </div>
                <span className="text-[0.68rem] uppercase text-beige">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Pedidos por estado">
          <ul className="space-y-2.5">
            {m.byStatus.map(({ s, n }) => (
              <li key={s} className="flex items-center justify-between text-sm">
                <StatusBadge status={s as never} />
                <span className="font-semibold text-bordo">{n}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Embudo (30 días)">
          {m.funnel.views === 0 ? <Empty>Aún no hay visitas registradas.</Empty> : (
            <ul className="space-y-3 text-sm">
              {[
                ["Vieron un producto", m.funnel.views, 100],
                ["Agregaron al carrito", m.funnel.carts, (m.funnel.carts / m.funnel.views) * 100],
                ["Enviaron pedido", m.funnel.checkouts, (m.funnel.checkouts / m.funnel.views) * 100],
              ].map(([l, n, p]) => (
                <li key={l as string}>
                  <div className="flex justify-between"><span className="text-beige">{l}</span><span className="font-semibold text-bordo">{n} <span className="font-normal text-beige">· {Math.round(p as number)}%</span></span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-arena"><div className="bg-metal h-full rounded-full" style={{ width: `${Math.min(100, p as number)}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Más vendidos">
          {m.top.length === 0 ? <Empty>Todavía no hay ventas.</Empty> : (
            <ol className="space-y-3 text-sm">
              {m.top.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3">
                  <span className="font-display text-2xl text-oro-oscuro">{i + 1}</span>
                  <span className="flex-1 truncate text-bordo">{t.name}</span>
                  <span className="text-beige">{t.qty} uds</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="Alertas de stock" action={<Link href="/admin/inventario" className="text-xs font-medium text-oro-oscuro underline underline-offset-4">Ver inventario</Link>}>
          {low.length === 0 ? <Empty>Todo el inventario está en orden ✓</Empty> : (
            <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
              {low.slice(0, 12).map(({ p, v }) => (
                <li key={v.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-bordo">{p.name} <span className="text-beige">· {v.color} {v.size}</span></span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${v.stock === 0 ? "bg-error/10 text-error" : "bg-alerta/12 text-alerta"}`}>{v.stock === 0 ? "Agotada" : `${v.stock} uds`}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Últimos pedidos" className="mt-4" action={<Link href="/admin/pedidos" className="text-xs font-medium text-oro-oscuro underline underline-offset-4">Ver todos</Link>}>
        {orders.length === 0 ? <Empty>Aún no hay pedidos. ¡Prueba comprar desde la tienda!</Empty> : (
          <ul className="divide-y divide-linea">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/pedidos?id=${o.id}`} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-bordo">{o.code} · {o.customer.name}</p>
                    <p className="text-xs text-beige">{formatDate(o.createdAt)}</p>
                  </div>
                  <StatusBadge status={o.status} />
                  <span className="w-24 text-right font-semibold text-bordo">{colones(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
