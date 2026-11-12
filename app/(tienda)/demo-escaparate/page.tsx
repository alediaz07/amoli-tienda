"use client";

import { ProductShowcase } from "@/components/ProductShowcase";
import { useData } from "@/lib/state/data";

/** Demo de diseño: escaparate de producto con modelo recortada. */
export default function DemoEscaparate() {
  const { products } = useData();
  return <div className="pt-6"><ProductShowcase products={products} /></div>;
}
