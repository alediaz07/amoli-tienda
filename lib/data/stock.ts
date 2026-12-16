import type { OrderItem, Product } from "../types";
import { StockError } from "./repository";

export interface StockChange {
  productId: string;
  variantId: string;
  delta: number;
}

/** Valida y calcula los cambios de stock de un pedido. Lanza StockError si no alcanza. */
export function planReservation(products: Product[], items: OrderItem[]): StockChange[] {
  const changes: StockChange[] = [];
  for (const it of items) {
    const p = products.find((x) => x.id === it.productId);
    const v = p?.variants.find((x) => x.id === it.variantId);
    if (!p || !v || !p.active || p.setConfig) {
      throw new StockError(`«${it.name}» ya no está disponible.`);
    }
    const reserved = changes.filter(c => c.productId === p.id && c.variantId === v.id).reduce((n, c) => n - c.delta, 0);
    if (!v.preorder && v.stock < it.qty + reserved) {
      throw new StockError(
        v.stock === 0
          ? `«${it.name}» (${it.color}, ${it.size}) se agotó.`
          : `Solo quedan ${v.stock} de «${it.name}» (${it.color}, ${it.size}).`,
      );
    }
    changes.push({ productId: p.id, variantId: v.id, delta: -Math.min(Math.max(0, v.stock - reserved), it.qty) });
  }
  return changes;
}

/** Aplica cambios a los productos (inmutable). El stock nunca baja de 0. */
export function applyChanges(products: Product[], changes: StockChange[]): Product[] {
  return products.map((p) => {
    const mine = changes.filter((c) => c.productId === p.id);
    if (!mine.length) return p;
    return {
      ...p,
      variants: p.variants.map((v) => {
        const d = mine.filter((c) => c.variantId === v.id).reduce((s, c) => s + c.delta, 0);
        return d ? { ...v, stock: Math.max(0, v.stock + d) } : v;
      }),
    };
  });
}

export function totalStock(p: Product): number {
  return p.variants.reduce((s, v) => s + v.stock, 0);
}

export function isLow(p: Product): boolean {
  const t = totalStock(p);
  return t > 0 && t <= p.lowStockThreshold * p.variants.length / 2;
}

