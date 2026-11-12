import type { OrderStatus } from "@/lib/types";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
      <div>
        <h1 className="font-display text-4xl text-bordo md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-beige">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, action }: { children: React.ReactNode; className?: string; title?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-linea bg-papel p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-bordo">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: string | number; hint?: string; tone?: "default" | "warn" }) {
  return (
    <div className="rounded-2xl border border-linea bg-papel p-4 md:p-5">
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-beige">{label}</p>
      <p className={`mt-2 text-2xl font-semibold md:text-3xl ${tone === "warn" ? "text-alerta" : "text-bordo"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-beige">{hint}</p>}
    </div>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  pendiente: "bg-alerta/12 text-alerta",
  confirmado: "bg-[#2b5f9e]/12 text-[#2b5f9e]",
  pagado: "bg-ok/12 text-ok",
  enviado: "bg-[#6b3f5e]/12 text-[#6b3f5e]",
  entregado: "bg-bordo/10 text-bordo",
  cancelado: "bg-error/10 text-error",
};
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  pagado: "Pagado",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.1em] ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-arena/40 px-4 py-8 text-center text-sm text-beige">{children}</p>;
}
