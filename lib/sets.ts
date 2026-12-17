import type { OrderItem, PieceChoice, Product, SetPiece, SetSelection, Variant } from "./types";
import { StockError } from "./data/repository";

const categoryFor: Record<SetPiece, Product["category"]> = {
  top: "tops",
  short: "shorts",
  leggings: "leggings",
};

function configuredIds(parent: Pick<Product, "setConfig">, piece: SetPiece): string[] {
  const config = parent.setConfig;
  if (!config) return [];
  if (piece === "top") return config.topIds ?? config.upperIds ?? [];
  if (piece === "short") return config.shortIds ?? config.lowerIds ?? [];
  return config.leggingIds ?? config.lowerIds ?? [];
}

export function setPieces(parent: Pick<Product, "id" | "setConfig">, products: Product[], piece: SetPiece): Product[] {
  return configuredIds(parent, piece).flatMap((id) => {
    const product = products.find((candidate) => candidate.id === id && candidate.id !== parent.id && candidate.active && !candidate.setConfig);
    return product?.category === categoryFor[piece] ? [product] : [];
  });
}

export function piecePhoto(product: Product, color: string) {
  return product.colorImages?.[color] ?? product.images;
}

export function setPrice(parent: Pick<Product, "setConfig">, top: Product, short: Product, leggings: Product): number {
  const sum = top.price + short.price + leggings.price;
  const special = parent.setConfig?.specialPrice;
  return typeof special === "number" && Number.isFinite(special) && special > 0 ? Math.min(special, sum) : sum;
}

export function resolveSet(parent: Product, products: Product[], selection: SetSelection) {
  if (!parent.active || !parent.setConfig || !selection?.top || !selection?.short || !selection?.leggings) return null;
  const resolve = (piece: SetPiece, choice: PieceChoice) => {
    const product = setPieces(parent, products, piece).find((candidate) => candidate.id === choice.productId);
    const variant = product?.variants.find((candidate) => candidate.id === choice.variantId);
    return product && variant ? { product, variant } : null;
  };
  const top = resolve("top", selection.top);
  const short = resolve("short", selection.short);
  const leggings = resolve("leggings", selection.leggings);
  const ids = new Set([top?.product.id, short?.product.id, leggings?.product.id]);
  return top && short && leggings && ids.size === 3
    ? { top, short, leggings, price: setPrice(parent, top.product, short.product, leggings.product) }
    : null;
}

export function componentItem(product: Product, variant: Variant, qty: number, price = product.price): OrderItem {
  return {
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    size: variant.size,
    color: variant.color,
    price,
    qty,
    image: piecePhoto(product, variant.color)[0],
  };
}

/** Local checkout mirrors the server: expand a set into its three real stock lines. */
export function expandSetItems(products: Product[], items: OrderItem[]): OrderItem[] {
  return items.flatMap((item) => {
    if (!item.setSelection) return [item];
    const parent = products.find((product) => product.id === item.productId);
    const set = parent && resolveSet(parent, products, item.setSelection);
    if (!set) throw new StockError("El conjunto seleccionado ya no está disponible.");
    const topPrice = Math.min(set.top.product.price, set.price);
    const shortPrice = Math.min(set.short.product.price, Math.max(0, set.price - topPrice));
    const leggingsPrice = set.price - topPrice - shortPrice;
    return [
      componentItem(set.top.product, set.top.variant, item.qty, topPrice),
      componentItem(set.short.product, set.short.variant, item.qty, shortPrice),
      componentItem(set.leggings.product, set.leggings.variant, item.qty, leggingsPrice),
    ];
  });
}

export function purchasable(variant: Variant, used = 0) {
  return used < (variant.preorder ? 99 : variant.stock);
}

export function setHasStock(parent: Product, products: Product[], size?: string): boolean {
  const available = (piece: SetPiece) =>
    setPieces(parent, products, piece).some((product) =>
      product.variants.some((variant) => (!size || variant.size === size) && purchasable(variant)),
    );
  return parent.setConfig?.allowSeparate
    ? available("top") || available("short") || available("leggings")
    : available("top") && available("short") && available("leggings");
}

export function catalogPrice(product: Product, products: Product[]): number {
  if (!product.setConfig) return product.price;
  const tops = setPieces(product, products, "top");
  const shorts = setPieces(product, products, "short");
  const leggings = setPieces(product, products, "leggings");
  const prices = tops.flatMap((top) =>
    shorts.flatMap((short) => leggings.map((legging) => setPrice(product, top, short, legging))),
  );
  if (product.setConfig.allowSeparate) {
    prices.push(...tops.map((item) => item.price), ...shorts.map((item) => item.price), ...leggings.map((item) => item.price));
  }
  return prices.length ? Math.min(...prices) : product.price;
}
