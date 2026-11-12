"use client";

import { useId } from "react";
import type { Category } from "@/lib/types";

/** Mezcla un color hex con blanco/negro. t = 0..1 */
function mix(hex: string, to: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex.length === 7 ? hex : "#4a0f22");
  const b = p(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

const STAR = "M0 -7C.3 -3 3 -.3 7 0 3 .3 .3 3 0 7 -.3 3 -3 .3 -7 0 -3 -.3 -.3 -3 0 -7Z";

/**
 * Prenda ilustrada colgando de su gancho. Sirve de ejemplo hasta que la dueña suba
 * fotos reales de cada prenda sola (Admin → Productos → Fotos de perchero).
 */
export function GarmentArt({
  category,
  color,
  side = "front",
  className = "",
  bg = "#f4efea",
}: {
  category: Category;
  color: string;
  side?: "front" | "back";
  className?: string;
  bg?: string;
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const light = mix(color, "#ffffff", 0.2);
  const dark = mix(color, "#000000", 0.38);
  const seam = mix(color, "#000000", 0.5);
  const fill = `url(#g${id})`;
  const back = side === "back";

  const bra = (
    <g>
      {back ? (
        <>
          <path d="M70 68 L112 112 M130 68 L88 112" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M72 108 Q100 118 128 108 L144 142 Q150 164 142 184 L58 184 Q50 164 56 142 Z" fill={fill} />
        </>
      ) : (
        <>
          <path d="M70 68 L76 112 M130 68 L124 112" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M72 106 Q100 142 128 106 L144 142 Q150 164 142 184 L58 184 Q50 164 56 142 Z" fill={fill} />
          <g transform="translate(100 156)" stroke="#d9a58f" strokeWidth=".9" fill="none"><path d={STAR} /></g>
        </>
      )}
      <path d="M53 170 Q100 182 147 170" stroke={seam} strokeOpacity=".4" fill="none" />
    </g>
  );

  const legs = (len: number) => (
    <g>
      <path
        d={`M60 80 H140 L147 116 L${len > 200 ? 134 : 138} ${len - 12} Q${len > 200 ? 133 : 137} ${len} 120 ${len} H108 Q103 ${len} 102 ${len - 14} L100 156 L98 ${len - 14} Q97 ${len} 92 ${len} H80 Q${len > 200 ? 67 : 63} ${len} ${len > 200 ? 66 : 62} ${len - 14} L${len > 200 ? 54 : 52} 116 Z`}
        fill={fill}
      />
      <path d="M60 94 H140" stroke={seam} strokeOpacity=".4" fill="none" />
      <path d={back ? "M100 94 V156" : "M100 156 V230"} stroke={seam} strokeOpacity=".28" fill="none" />
      {!back && <g transform="translate(116 112)" stroke="#d9a58f" strokeWidth=".9" fill="none"><path d={STAR} /></g>}
      {back && <path d="M62 112 Q100 128 138 112" stroke={seam} strokeOpacity=".4" fill="none" />}
    </g>
  );

  const suit = (
    <g>
      <path
        d="M64 70 Q100 90 136 70 L178 156 L162 166 L138 124 L136 176 Q142 188 140 208 H104 L100 200 L96 208 H60 Q58 188 64 176 L62 124 L38 166 L22 156 Z"
        fill={fill}
      />
      {back ? (
        <path d="M88 100 Q100 94 112 100 L109 128 Q100 136 91 128 Z" fill={bg} />
      ) : (
        <g transform="translate(100 112)" stroke="#d9a58f" strokeWidth=".9" fill="none"><path d={STAR} /></g>
      )}
      <path d="M62 178 Q100 190 138 178" stroke={seam} strokeOpacity=".35" fill="none" />
    </g>
  );

  let garment: React.ReactNode;
  switch (category) {
    case "tops":
      garment = bra;
      break;
    case "leggings":
      garment = legs(288);
      break;
    case "shorts":
      garment = legs(204);
      break;
    case "enterizos":
      garment = suit;
      break;
    default: // sets: top + legging
      garment = (
        <>
          <g transform="translate(22 0) scale(.78)">{bra}</g>
          <g transform="translate(31 96) scale(.62)">{legs(290)}</g>
        </>
      );
  }

  const clips = category === "leggings" || category === "shorts" || category === "sets";
  // Alto del lienzo según la prenda, para que las cortas no dejen espacio vacío
  const H = { tops: 232, shorts: 252, enterizos: 262, leggings: 320, sets: 320 }[category as "tops" | "shorts" | "enterizos" | "leggings" | "sets"] ?? 320;

  return (
    <svg viewBox={`0 0 200 ${H}`} className={className} role="img" aria-label={`${category} ${side === "back" ? "espalda" : "frente"}`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset=".55" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a86d58" />
          <stop offset=".5" stopColor="#f3d3c0" />
          <stop offset="1" stopColor="#b97e69" />
        </linearGradient>
        <filter id={`s${id}`} x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#39000f" floodOpacity=".22" />
        </filter>
      </defs>
      <g transform="translate(0 20)" filter={`url(#s${id})`}>{garment}</g>
      {/* Gancho */}
      <g stroke={`url(#m${id})`} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M100 52 V34 C100 20 116 20 116 32" />
        <path d="M100 52 L34 84 Q28 87 36 88 H164 Q172 87 166 84 Z" />
      </g>
      {clips && (
        <g fill={`url(#m${id})`}>
          <rect x="58" y="86" width="9" height="16" rx="2" />
          <rect x="133" y="86" width="9" height="16" rx="2" />
        </g>
      )}
    </svg>
  );
}
