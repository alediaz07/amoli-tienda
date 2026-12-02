// Sin redondeo: si el precio tiene céntimos se muestran (₡12 345,50); si no, entero (₡27 500).
const nf = new Intl.NumberFormat("es-CR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Quita el ruido de coma flotante (0.1 + 0.2) sin redondear precios reales: 2 decimales. */
export function money(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** ₡27.500 */
export function colones(n: number): string {
  return `₡${nf.formatToParts(money(n)).map((part) => part.type === "group" ? "." : part.value).join("")}`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function uid(prefix = ""): string {
  return prefix + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function formatDate(ts: number): string {
  return new Intl.DateTimeFormat("es-CR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);
}
