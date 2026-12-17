import { describe, expect, it } from "vitest";
import { expandSetItems, componentItem, resolveSet, setHasStock, catalogPrice } from "../sets";
import { applyChanges, planReservation } from "../data/stock";
import type { Product, SetSelection } from "../types";

const piece = (id: string, category: Product["category"], price: number, size: "S" | "M"): Product => ({
  id, name: id, slug: id, category, price, active: true, featured: false, createdAt: 0,
  tagline: "", description: "", details: [], fabric: "", images: ["ph:#000"], lowStockThreshold: 1,
  variants: [{ id: id + "-v", size, color: "Negro", colorHex: "#000", sku: id, stock: 2 }],
});
const top = piece("top", "tops", 16990, "S");
const short = piece("short", "shorts", 17990, "M");
const leggings = piece("leggings", "leggings", 22990, "M");
const set: Product = {
  ...piece("olivia", "sets", 57970, "S"),
  variants: [],
  setConfig: { topIds: [top.id], shortIds: [short.id], leggingIds: [leggings.id], allowSeparate: true, specialPrice: 49990 },
};
const selection: SetSelection = {
  top: { productId: top.id, variantId: top.variants[0].id },
  short: { productId: short.id, variantId: short.variants[0].id },
  leggings: { productId: leggings.id, variantId: leggings.variants[0].id },
};
const line = { ...componentItem(set, top.variants[0], 1), setSelection: selection };
const products = [set, top, short, leggings];

describe("linked three-piece sets", () => {
  it("resolves independent sizes and expands to three stock lines", () => {
    const items = expandSetItems(products, [line]);
    expect(items.map((item) => [item.productId, item.size, item.price])).toEqual([
      ["top", "S", 16990],
      ["short", "M", 17990],
      ["leggings", "M", 15010],
    ]);
    const result = applyChanges(products, planReservation(products, items));
    expect(result.slice(1).map((product) => product.variants[0].stock)).toEqual([1, 1, 1]);
    expect(catalogPrice(set, products)).toBe(16990);
  });

  it("blocks a set containing an unlinked or hidden product", () => {
    expect(resolveSet(set, [set, { ...top, active: false }, short, leggings], selection)).toBeNull();
    expect(() => expandSetItems(products, [{ ...line, setSelection: { ...selection, top: { productId: short.id, variantId: short.variants[0].id } } }])).toThrow();
  });

  it("rejects combined demand from single pieces and sets when stock is insufficient", () => {
    const items = expandSetItems(products, [line, componentItem(top, top.variants[0], 2)]);
    expect(() => planReservation(products, items)).toThrow();
  });

  it("preserves the original sum when the special price is higher and requires all three pieces", () => {
    expect(resolveSet({ ...set, setConfig: { ...set.setConfig!, specialPrice: 70000 } }, products, selection)?.price).toBe(57970);
    const empty = { ...leggings, variants: [{ ...leggings.variants[0], stock: 0 }] };
    expect(setHasStock({ ...set, setConfig: { ...set.setConfig!, allowSeparate: false } }, [set, top, short, empty])).toBe(false);
  });

  it("only reserves physical units for preorders", () => {
    const product = { ...top, variants: [{ ...top.variants[0], stock: 1, preorder: true }] };
    expect(planReservation([product], [componentItem(product, product.variants[0], 3)])[0].delta).toBe(-1);
  });
});
