import type { DeliveryMethod, ShippingSettings } from "./types";

export interface CartLine {
  price: number;
  qty: number;
}

export function subtotalOf(lines: CartLine[]): number {
  return lines.reduce((s, l) => s + l.price * l.qty, 0);
}

/** Envío: gratis sobre el umbral (excepto retiro que usa su propia tarifa). */
export function shippingFor(
  subtotal: number,
  method: DeliveryMethod,
  cfg: ShippingSettings,
): number {
  if (subtotal <= 0) return 0;
  if (method === "retiro") return cfg.retiroFee;
  if (subtotal >= cfg.freeThreshold) return 0;
  return method === "gam" ? cfg.gamFee : cfg.restoFee;
}

export function totalsFor(
  lines: CartLine[],
  method: DeliveryMethod,
  cfg: ShippingSettings,
) {
  const subtotal = subtotalOf(lines);
  const shipping = shippingFor(subtotal, method, cfg);
  return { subtotal, shipping, total: subtotal + shipping };
}

/** Cuánto falta para envío gratis (0 si ya lo tiene). */
export function remainingForFree(subtotal: number, cfg: ShippingSettings): number {
  return Math.max(0, cfg.freeThreshold - subtotal);
}
