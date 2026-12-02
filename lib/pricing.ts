import type { DeliveryMethod, ShippingSettings } from "./types";

export interface CartLine {
  price: number;
  qty: number;
}

export function subtotalOf(lines: CartLine[]): number {
  return lines.reduce((s, l) => s + l.price * l.qty, 0);
}

/** Aplica la tarifa configurada por método de entrega, independientemente del subtotal. */
export function shippingFor(
  subtotal: number,
  method: DeliveryMethod,
  cfg: ShippingSettings,
): number {
  if (subtotal <= 0) return 0;
  if (method === "retiro") return cfg.retiroFee;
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

