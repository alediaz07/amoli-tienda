import Link from "next/link";

/** Selector flotante para comparar las tres opciones de diseño (temporal). */
export function OptionSwitcher({ current }: { current: "Final" | "A" | "B" | "C" }) {
  return (
    <div className="fixed bottom-4 left-1/2 z-[55] flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/95 p-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em] shadow-xl ring-1 ring-black/10">
      {(
        [
          ["Final", "/"],
          ["A", "/version-a"],
          ["B", "/opciones/b"],
          ["C", "/opciones/c"],
        ] as const
      ).map(([l, h]) => (
        <Link key={l} href={h} className={`rounded-full px-4 py-2 ${current === l ? "bg-[#39000f] text-white" : "text-[#39000f] hover:bg-black/5"}`}>
          {l === "Final" ? "Final" : `Opción ${l}`}
        </Link>
      ))}
    </div>
  );
}
