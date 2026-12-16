import type { OrderItem, PieceChoice, Product, SetSelection, Variant } from "./types";
import { StockError } from "./data/repository";

export function setPieces(parent: Pick<Product, "id" | "setConfig">, products: Product[], side: "upper" | "lower"): Product[] {
  const ids = side === "upper" ? parent.setConfig?.upperIds : parent.setConfig?.lowerIds;
  return (ids ?? []).flatMap(id => {
    const p = products.find(p => p.id === id && p.id !== parent.id && p.active && !p.setConfig);
    return p && (side === "upper" ? p.category === "tops" : ["leggings", "shorts"].includes(p.category)) ? [p] : [];
  });
}

export function piecePhoto(p: Product, color: string) {
  return p.colorImages?.[color] ?? p.images;
}

export function setPrice(parent: Pick<Product, "setConfig">, upper: Product, lower: Product): number {
  const sum = upper.price + lower.price;
  const special = parent.setConfig?.specialPrice;
  return typeof special === "number" && Number.isFinite(special) && special > 0 ? Math.min(special, sum) : sum;
}

export function resolveSet(parent: Product, products: Product[], selection: SetSelection) {
  if (!parent.active || !parent.setConfig || !selection?.upper || !selection?.lower) return null;
  const resolve = (side: "upper" | "lower", choice: PieceChoice) => {
    const product = setPieces(parent, products, side).find(p => p.id === choice.productId);
    const variant = product?.variants.find(v => v.id === choice.variantId);
    return product && variant ? { product, variant } : null;
  };
  const upper = resolve("upper", selection.upper), lower = resolve("lower", selection.lower);
  return upper && lower && upper.product.id !== lower.product.id ? { upper, lower, price: setPrice(parent, upper.product, lower.product) } : null;
}

export function componentItem(p: Product, v: Variant, qty: number, price = p.price): OrderItem {
  return { productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, price, qty, image: piecePhoto(p, v.color)[0] };
}

/** Local checkout mirrors the server: expand a set into real stock lines. */
export function expandSetItems(products: Product[], items: OrderItem[]): OrderItem[] {
  return items.flatMap(item => {
    if (!item.setSelection) return [item];
    const parent = products.find(p => p.id === item.productId);
    const pair = parent && resolveSet(parent, products, item.setSelection);
    if (!pair) throw new StockError("El conjunto seleccionado ya no está disponible.");
    const upperPrice = Math.min(pair.upper.product.price, pair.price);
    return [
      componentItem(pair.upper.product, pair.upper.variant, item.qty, upperPrice),
      componentItem(pair.lower.product, pair.lower.variant, item.qty, pair.price - upperPrice),
    ];
  });
}

export function purchasable(v: Variant, used = 0) {
  return used < (v.preorder ? 99 : v.stock);
}

export function setHasStock(parent: Product, products: Product[], size?: string): boolean {
  const available = (side: "upper" | "lower") => setPieces(parent, products, side).some(p => p.variants.some(v => (!size || v.size === size) && purchasable(v)));
  return parent.setConfig?.allowSeparate ? available("upper") || available("lower") : available("upper") && available("lower");
}

export function catalogPrice(p: Product, products: Product[]): number {
  if (!p.setConfig) return p.price;
  const upper = setPieces(p, products, "upper"), lower = setPieces(p, products, "lower");
  const prices = upper.flatMap(u => lower.map(l => setPrice(p, u, l)));
  if (p.setConfig.allowSeparate) prices.push(...upper.map(u => u.price), ...lower.map(l => l.price));
  return prices.length ? Math.min(...prices) : p.price;
}
