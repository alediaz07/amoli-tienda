"use client";

import { OutfitBuilder } from "@/components/OutfitBuilder";
import { useData } from "@/lib/state/data";

/** Demo de diseño: armador de outfits (el mismo que está en el inicio). */
export default function DemoArmador() {
  const { products } = useData();
  return <div className="pt-6"><OutfitBuilder products={products} /></div>;
}
