/**
 * Configuración del armador de outfits.
 * Cada opción apunta a un producto del catálogo y a una imagen de capa (WebP con fondo transparente)
 * del MISMO tamaño y posición que la modelo base, para poder apilarlas.
 * Hoy las capas son una demostración generada a partir de una foto; con la sesión de fotos real se
 * reemplazan los archivos (o se agregan opciones) sin tocar el diseño.
 */
export const OUTFIT_BASE = "/brand/outfit/base.webp";
export const OUTFIT_RATIO = 706 / 1291;

export interface OutfitOption {
  id: string;
  label: string;
  productId: string;
  colors: string[];
  /** Capa de foto (vista con foto). Sin capa = solo se ve en la vista 360°. */
  layer?: (color: string) => string;
}
export type SlotId = "cap" | "sleeves" | "top" | "bottom";
export interface OutfitSlot {
  id: SlotId;
  label: string;
  required: boolean;
  z: number;
  options: OutfitOption[];
}

const L = (prefix: string) => (c: string) => `/brand/outfit/${prefix}-${c.toLowerCase()}.webp`;

export const OUTFIT_SLOTS: OutfitSlot[] = [
  {
    id: "cap",
    label: "Gorra",
    required: false,
    z: 40,
    options: [
      { id: "clasica", label: "Gorra Amolí", productId: "p15", colors: ["Berry", "Negro", "Blanco", "Beige"] },
      { id: "visera", label: "Visera Sol", productId: "p16", colors: ["Rosa", "Negro", "Blanco", "Berry"] },
      { id: "bucket", label: "Bucket Brisa", productId: "p17", colors: ["Beige", "Negro", "Berry", "Blanco"] },
    ],
  },
  {
    id: "sleeves",
    label: "Mangas",
    required: false,
    z: 30,
    options: [
      { id: "halo", label: "Mangas Halo", productId: "p11", colors: ["Berry", "Negro", "Blanco", "Rosa"], layer: L("sleeves-halo") },
      { id: "luz", label: "Mangas Luz", productId: "p14", colors: ["Berry", "Negro", "Blanco", "Rosa"], layer: L("sleeves-luz") },
    ],
  },
  {
    id: "top",
    label: "Parte de arriba",
    required: true,
    z: 20,
    options: [
      { id: "estela", label: "Top Estela", productId: "p7", colors: ["Berry", "Rosa", "Blanco", "Negro"], layer: L("top-estela") },
      { id: "brisa", label: "Top Brisa", productId: "p8", colors: ["Rosa", "Grape", "Negro"], layer: L("top-brisa") },
      { id: "sol", label: "Top Sol", productId: "p13", colors: ["Berry", "Blanco", "Negro", "Beige"], layer: L("top-sol") },
    ],
  },
  {
    id: "bottom",
    label: "Parte de abajo",
    required: true,
    z: 10,
    options: [
      { id: "alba", label: "Short Alba", productId: "p10", colors: ["Negro", "Grape"], layer: L("bottom-alba") },
      { id: "viento", label: "Short Viento", productId: "p9", colors: ["Berry", "Negro", "Beige", "Rosa"], layer: L("bottom-viento") },
      { id: "biker", label: "Biker Duna", productId: "p12", colors: ["Berry", "Negro", "Beige", "Blanco"], layer: L("bottom-biker") },
      { id: "capri", label: "Capri Marea", productId: "p6", colors: ["Berry", "Negro", "Beige"], layer: L("bottom-capri") },
      { id: "luna", label: "Legging Luna", productId: "p4", colors: ["Berry", "Negro", "Grape", "Beige"], layer: L("bottom-luna") },
    ],
  },
];
