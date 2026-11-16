"use client";

import { useMemo, useState } from "react";
import { Empty, PageHeader } from "@/components/admin";
import { IconWhatsApp } from "@/components/ui";
import { colones, formatDate } from "@/lib/format";
import { useRepoQuery } from "@/lib/state/data";
import type { Order } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";

export default function Customers() {
  const { data: orders } = useRepoQuery((r) => r.listOrders(), [] as Order[]);
  const [q, setQ] = useState("");

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; orders: number; spent: number; last: number; where: string }>();
    for (const o of orders) {
      if (o.status === "cancelado") continue;
      if (!o.customer.phone.trim()) continue; // ventas manuales sin datos de clienta
      const key = o.customer.phone.replace(/\D/g, "").replace(/^506/, "");
      const c = map.get(key) ?? { name: o.customer.name, phone: o.customer.phone, orders: 0, spent: 0, last: 0, where: "" };
      c.orders += 1;
      c.spent += o.total;
      if (o.createdAt > c.last) { c.last = o.createdAt; c.name = o.customer.name; c.where = `${o.customer.canton}, ${o.customer.province}`; }
      map.set(key, c);
    }
    const s = q.trim().toLowerCase();
    return [...map.values()].filter((c) => !s || c.name.toLowerCase().includes(s) || c.phone.includes(s)).sort((a, b) => b.spent - a.spent);
  }, [orders, q]);

  return (
    <>
      <PageHeader title="Clientas" subtitle={`${customers.length} clientas`} />
      <input className="field mb-4" type="search" placeholder="Buscar por nombre o teléfono…" value={q} onChange={(e) => setQ(e.target.value)} />
      {customers.length === 0 ? <Empty>Las clientas aparecerán aquí cuando lleguen los primeros pedidos.</Empty> : (
        <ul className="space-y-2.5">
          {customers.map((c) => (
            <li key={c.phone} className="flex items-center gap-3 rounded-2xl border border-linea bg-papel p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-bordo">{c.name} {c.orders > 1 && <span className="ml-1 rounded-full bg-oro-claro px-2 py-0.5 text-[0.65rem] font-bold uppercase text-bordo">Recurrente</span>}</p>
                <p className="truncate text-xs text-beige">{c.phone} · {c.where} · última compra {formatDate(c.last)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-bordo">{colones(c.spent)}</p>
                <p className="text-xs text-beige">{c.orders} {c.orders === 1 ? "pedido" : "pedidos"}</p>
              </div>
              <a href={whatsappUrl(c.phone, `Hola ${c.name.split(" ")[0]} 💛 Soy de AMOLÍ.`)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${c.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f9d55] text-white"><IconWhatsApp width={20} height={20} /></a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
