"use client";

import { useEffect } from "react";
import { IconClose } from "./ui";

/** Medidas de referencia en cm — CONFIRMAR con el patronaje real de AMOLÍ. */
export const SIZE_TABLE = [
  { size: "XS", bust: "76–80", waist: "60–64", hip: "84–88" },
  { size: "S", bust: "80–86", waist: "64–70", hip: "88–94" },
  { size: "M", bust: "86–92", waist: "70–76", hip: "94–100" },
  { size: "L", bust: "92–98", waist: "76–82", hip: "100–106" },
  { size: "XL", bust: "98–106", waist: "82–90", hip: "106–114" },
];

export function SizeTable() {
  return (
    <div className="overflow-hidden rounded-xl border border-linea">
      <table className="w-full text-center text-sm">
        <thead className="bg-bordo text-[0.7rem] uppercase tracking-[0.16em] text-white">
          <tr>
            <th className="py-3">Talla</th>
            <th>Busto (cm)</th>
            <th>Cintura (cm)</th>
            <th>Cadera (cm)</th>
          </tr>
        </thead>
        <tbody>
          {SIZE_TABLE.map((r, i) => (
            <tr key={r.size} className={i % 2 ? "bg-arena/40" : "bg-papel"}>
              <td className="py-3 font-semibold text-bordo">{r.size}</td>
              <td>{r.bust}</td>
              <td>{r.waist}</td>
              <td>{r.hip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label="Guía de tallas">
      <div className="fade absolute inset-0 bg-tinta/55" onClick={onClose} />
      <div className="fade relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-crema p-6 md:max-w-xl md:rounded-3xl md:p-8">
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 p-2 text-bordo">
          <IconClose />
        </button>
        <h2 className="font-display text-4xl text-bordo">Guía de tallas</h2>
        <p className="mt-2 text-sm text-beige">Mide tu cuerpo sin ropa ajustada. Si estás entre dos tallas, elige la mayor para más comodidad. Recuerda: ¡el primer cambio de talla es gratis!</p>
        <div className="mt-5"><SizeTable /></div>
        <p className="mt-4 text-[0.75rem] text-beige">Medidas de referencia del cuerpo. ¿Dudas? Escríbenos por WhatsApp y te asesoramos.</p>
      </div>
    </div>
  );
}
