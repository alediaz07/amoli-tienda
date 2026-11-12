"use client";

import { ClothingRail } from "@/components/ClothingRail";
import { useData } from "@/lib/state/data";

/** Demo de diseño: perchero virtual (referencia: reel de w.wearebrand). */
export default function DemoPerchero() {
  const { products } = useData();
  return <div className="pt-6"><ClothingRail products={products} /></div>;
}
