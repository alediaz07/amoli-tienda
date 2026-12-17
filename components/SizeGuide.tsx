"use client";

import { useEffect } from "react";
import { DEFAULT_SIZE_GUIDE } from "@/lib/seed";
import { useData } from "@/lib/state/data";
import type { SizeGuideSettings } from "@/lib/types";
import { IconClose } from "./ui";

function useSizeGuide(): SizeGuideSettings {
  const { settings } = useData();
  return settings.sizeGuide ?? DEFAULT_SIZE_GUIDE;
}

export function SizeGuideIntro({ className = "" }: { className?: string }) {
  const guide = useSizeGuide();
  return <p className={className}>{guide.intro}</p>;
}

export function SizeGuideNote({ className = "" }: { className?: string }) {
  const guide = useSizeGuide();
  return <p className={className}>{guide.note}</p>;
}

export function SizeTable() {
  const guide = useSizeGuide();
  return (
    <div className="overflow-x-auto rounded-xl border border-linea">
      <table className="w-full min-w-[520px] text-center text-sm">
        <thead className="bg-bordo text-[0.7rem] uppercase tracking-[0.16em] text-white">
          <tr>
            <th className="px-2 py-3">Talla</th>
            <th className="px-2">Busto (cm)</th>
            <th className="px-2">Cintura (cm)</th>
            <th className="px-2">Cadera (cm)</th>
          </tr>
        </thead>
        <tbody>
          {guide.rows.map((row, index) => (
            <tr key={`${row.size}-${index}`} className={index % 2 ? "bg-arena/40" : "bg-papel"}>
              <td className="px-2 py-3 font-semibold text-bordo">{row.size}</td>
              <td className="px-2">{row.bust}</td>
              <td className="px-2">{row.waist}</td>
              <td className="px-2">{row.hip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const guide = useSizeGuide();

  useEffect(() => {
    if (!open) return;
    const keydown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", keydown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keydown);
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
        <p className="mt-2 pr-8 text-sm text-beige">{guide.intro}</p>
        <div className="mt-5"><SizeTable /></div>
        <p className="mt-4 text-[0.75rem] text-beige">{guide.note}</p>
      </div>
    </div>
  );
}
