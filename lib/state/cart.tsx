"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { OrderItem, Product, Variant, SetSelection } from "../types";
import { componentItem, resolveSet, purchasable } from "../sets";
import { useData } from "./data";

interface StoredLine {
  productId: string;
  variantId: string;
  qty: number;
  setSelection?: SetSelection;
}

export interface CartLineView extends OrderItem {
  stock: number;
  preorder: boolean;
  slug: string;
}

interface CartCtx {
  lines: CartLineView[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (p: Product, v: Variant, qty?: number) => void;
  addSet: (p: Product, selection: SetSelection) => void;
  used: (productId: string, variantId: string) => number;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  lastAdded: string | null;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "amoli-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { products, repo } = useData();
  const [stored, setStored] = useState<StoredLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setStored(JSON.parse(raw));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(stored));
    } catch {}
  }, [stored, hydrated]);

  const choices = (l: StoredLine) => l.setSelection
    ? [l.setSelection.top, l.setSelection.short, l.setSelection.leggings].filter((choice): choice is SetSelection["top"] => !!choice)
    : [{ productId: l.productId, variantId: l.variantId }];
  const usedIn = (list: StoredLine[], productId: string, variantId: string, except?: string) =>
    list.filter(l => l.variantId !== except && choices(l).some(c => c.productId === productId && c.variantId === variantId)).reduce((n, l) => n + l.qty, 0);

  const used = (productId: string, variantId: string) => usedIn(stored, productId, variantId);

  const lines = useMemo<CartLineView[]>(() => {
    const out: CartLineView[] = [];
    for (const l of stored) {
      const p = products.find((x) => x.id === l.productId);
      if (!p?.active) continue;
      if (l.setSelection) {
        const set = resolveSet(p, products, l.setSelection);
        if (!set) continue;
        const pieces = [set.top, set.short, set.leggings];
        const max = Math.min(...pieces.map(({ product, variant }) =>
          Math.max(0, (variant.preorder ? 99 : variant.stock) - usedIn(stored, product.id, variant.id, l.variantId))));
        out.push({
          productId: p.id,
          variantId: l.variantId,
          setSelection: l.setSelection,
          name: p.name + " · " + pieces.map(({ product }) => product.name).join(" + "),
          size: set.top.variant.size,
          color: [
            "Top: " + set.top.variant.color + " (" + set.top.variant.size + ")",
            "Short: " + set.short.variant.color + " (" + set.short.variant.size + ")",
            "Leggings: " + set.leggings.variant.color + " (" + set.leggings.variant.size + ")",
          ].join(" · "),
          price: set.price,
          qty: l.qty,
          image: p.images[0],
          stock: max,
          preorder: false,
          slug: p.slug,
        });
        continue;
      }
      const v = p.variants.find((x) => x.id === l.variantId);
      if (!v || p.setConfig) continue;
      out.push({ ...componentItem(p, v, l.qty), stock: Math.max(0, (v.preorder ? 99 : v.stock) - usedIn(stored, p.id, v.id, l.variantId)), preorder: !!v.preorder && !stored.some(x => x.setSelection && choices(x).some(c => c.productId === p.id && c.variantId === v.id)), slug: p.slug });
    }
    return out;
  // Helpers only depend on their arguments.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored, products]);

  const add = useCallback((p: Product, v: Variant, qty = 1) => {
    if (!p.active || p.setConfig || qty <= 0) return;
    setStored(prev => {
      const remaining = (v.preorder ? 99 : v.stock) - usedIn(prev, p.id, v.id);
      if (remaining <= 0) return prev;
      const cur = prev.find(l => l.variantId === v.id);
      const n = Math.min(remaining, qty);
      return cur ? prev.map(l => l === cur ? { ...l, qty: l.qty + n } : l) : [...prev, { productId: p.id, variantId: v.id, qty: n }];
    });
    setLastAdded(v.id);
    void repo.track("add_to_cart", p.id);
    setOpen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo]);

  const addSet = useCallback((p: Product, selection: SetSelection) => {
    const set = resolveSet(p, products, selection);
    if (!set) return;
    const id = "set:" + JSON.stringify([p.id, selection.top, selection.short, selection.leggings]);
    setStored(prev => {
      if (![set.top, set.short, set.leggings].every(({ product, variant }) => purchasable(variant, usedIn(prev, product.id, variant.id)))) return prev;
      const cur = prev.find(l => l.variantId === id);
      return cur ? prev.map(l => l === cur ? { ...l, qty: l.qty + 1 } : l) : [...prev, { productId: p.id, variantId: id, qty: 1, setSelection: selection }];
    });
    setLastAdded(id);
    void repo.track("add_to_cart", p.id);
    setOpen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, repo]);

  const setQty = useCallback((variantId: string, qty: number) => {
    const line = lines.find(l => l.variantId === variantId);
    if (!line) return;
    const n = Math.max(0, Math.min(line.preorder ? 99 : line.stock, Math.floor(qty)));
    setStored(prev => n <= 0 ? prev.filter(l => l.variantId !== variantId) : prev.map(l => l.variantId === variantId ? { ...l, qty: n } : l));
  }, [lines]);
  const remove = useCallback((variantId: string) => setStored((p) => p.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setStored([]), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.price * l.qty, 0),
      open,
      setOpen,
      add,
      addSet,
      used,
      setQty,
      remove,
      clear,
      lastAdded,
    }),
    [lines, open, add, addSet, stored, setQty, remove, clear, lastAdded],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart fuera de CartProvider");
  return v;
}

