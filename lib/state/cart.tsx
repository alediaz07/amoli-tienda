"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { OrderItem, Product, Variant } from "../types";
import { useData } from "./data";

interface StoredLine {
  productId: string;
  variantId: string;
  qty: number;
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

  const lines = useMemo<CartLineView[]>(() => {
    const out: CartLineView[] = [];
    for (const l of stored) {
      const p = products.find((x) => x.id === l.productId);
      const v = p?.variants.find((x) => x.id === l.variantId);
      if (!p || !v || !p.active) continue;
      out.push({
        productId: p.id,
        variantId: v.id,
        name: p.name,
        size: v.size,
        color: v.color,
        price: p.price,
        qty: l.qty,
        image: p.images[0],
        stock: v.stock,
        preorder: !!v.preorder,
        slug: p.slug,
      });
    }
    return out;
  }, [stored, products]);

  const add = useCallback(
    (p: Product, v: Variant, qty = 1) => {
      setStored((prev) => {
        const cur = prev.find((l) => l.variantId === v.id);
        const max = v.preorder ? 99 : v.stock;
        if (cur) {
          return prev.map((l) => (l.variantId === v.id ? { ...l, qty: Math.min(max, l.qty + qty) } : l));
        }
        return [...prev, { productId: p.id, variantId: v.id, qty: Math.min(max, qty) }];
      });
      setLastAdded(v.id);
      void repo.track("add_to_cart", p.id);
      setOpen(true);
    },
    [repo],
  );

  const setQty = useCallback((variantId: string, qty: number) => {
    setStored((prev) =>
      qty <= 0 ? prev.filter((l) => l.variantId !== variantId) : prev.map((l) => (l.variantId === variantId ? { ...l, qty } : l)),
    );
  }, []);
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
      setQty,
      remove,
      clear,
      lastAdded,
    }),
    [lines, open, add, setQty, remove, clear, lastAdded],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart fuera de CartProvider");
  return v;
}
