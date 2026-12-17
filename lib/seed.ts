import type { Category, Product, Settings, SiteImages, Size, Variant } from "./types";

/** Colores de la colección (paleta del BrandKit + rosa de campaña). */
export const SEED_VERSION = 9;

export const COLORS = {
  Berry: "#4A0F22",
  Grape: "#765C88",
  Blanco: "#F4EFEA",
  Negro: "#141012",
  Rosa: "#E7B6C6",
  Beige: "#A48472",
  Rojo: "#A3162A",
  Ciruela: "#4A3044",
  Vino: "#5E1730",
  Amarillo: "#F1E08A",
  Petróleo: "#1F4C5C",
} as const;
type ColorName = keyof typeof COLORS;

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];
// XS y XL se producen ~35 % menos que S/M/L (recomendación del estudio, §8.4)
const BASE_STOCK: Record<string, number> = { XS: 4, S: 8, M: 9, L: 8, XL: 5 };

function variants(code: string, colors: ColorName[], seedKey: number): Variant[] {
  const out: Variant[] = [];
  colors.forEach((color, ci) => {
    SIZES.forEach((size, si) => {
      const jitter = (seedKey * 7 + ci * 3 + si * 5) % 4; // determinista
      out.push({
        id: `${code}-${color}-${size}`.toLowerCase(),
        size,
        color,
        colorHex: COLORS[color],
        sku: `AM-${code}-${color.slice(0, 3).toUpperCase()}-${size}`,
        stock: Math.max(0, BASE_STOCK[size] + jitter - 1),
        preorder: false,
      });
    });
  });
  return out;
}

const FABRIC = "90 % nylon · 10 % spandex, suave, compresiva y opaca (no se transparenta).";
const DETAILS = [
  "Logo de estrella en PVC silicona oro rosa",
  "Tela de secado rápido y efecto segunda piel",
  "Costuras planas: cero roces",
  "Hecha para tu vida real: del gym al brunch",
];

interface Raw {
  n: number;
  name: string;
  slug?: string;
  category: Category;
  tagline: string;
  description: string;
  price: number;
  compareAt?: number;
  colors: ColorName[];
  images: string[];
  colorImages?: Record<string, string[]>;
  rail?: Product["rail"];
  model?: Product["model"];
  featured?: boolean;
  isNew?: boolean;
}

const ph = (prod: string, col: string, n: number) => `/catalog/${prod}-${col}-${n}.webp`;
const shots = (prod: string, col: string, n: number) => Array.from({ length: n }, (_, i) => ph(prod, col, i + 1));

const RAW: Raw[] = [
  {
    n: 1,
    name: "Set Ivy",
    category: "sets",
    tagline: "Top halter + biker short de tiro alto",
    description:
      "Top halter de soporte medio con espalda de tiras y biker short de tiro alto que no se sube. Un set que se ve increíble en el gym y en el café de después.",
    price: 32500,
    colors: ["Rojo", "Ciruela", "Amarillo", "Rosa"],
    images: shots("ivy", "rojo", 5),
    colorImages: { Rojo: shots("ivy", "rojo", 5), Ciruela: shots("ivy", "ciruela", 5), Amarillo: shots("ivy", "amarillo", 5), Rosa: shots("ivy", "rosa", 4) },
    featured: true,
    isNew: true,
  },
  {
    n: 2,
    name: "Enterizo Olivia",
    slug: "enterizo-flare",
    category: "enterizos",
    tagline: "Enterizo con pierna flare y espalda cruzada",
    description:
      "Una sola pieza que estiliza de pies a cabeza: top de tirantes con espalda cruzada y pierna flare que alarga. Cero esfuerzo, máximo estilo.",
    price: 38500,
    colors: ["Rojo", "Ciruela", "Petróleo", "Negro"],
    images: shots("flare", "rojo", 5),
    colorImages: { Rojo: shots("flare", "rojo", 5), Ciruela: shots("flare", "ciruela", 5), Petróleo: shots("flare", "petroleo", 4), Negro: shots("flare", "negro", 1) },
    featured: true,
    isNew: true,
  },
  {
    n: 3,
    name: "Enterizo Siren",
    slug: "enterizo-aura",
    category: "enterizos",
    tagline: "Enterizo corto manga larga con estrella",
    description:
      "Una sola pieza, cero esfuerzo. Manga larga con agujero para el pulgar, short integrado y la estrella AMOLÍ en el pecho. Suave, cómodo y con efecto segunda piel.",
    price: 27990,
    colors: ["Blanco", "Ciruela", "Vino", "Negro"],
    images: shots("aura", "blanco", 5),
    colorImages: { Blanco: shots("aura", "blanco", 5), Ciruela: shots("aura", "ciruela", 1) },
    featured: true,
  },
  {
    n: 4,
    name: "Mangas Lux",
    slug: "bolero-halo",
    category: "accesorios",
    tagline: "Bolero de manga larga con cuello alto",
    description:
      "Bolero de manga larga y cuello alto que se combina con cualquier top o enterizo. Abriga en el estudio y completa tu outfit.",
    price: 15990,
    colors: ["Amarillo"],
    images: shots("bolero", "amarillo", 5),
  },
];

export function buildSeedProducts(): Product[] {
  const now = Date.now();
  return RAW.map((r) => ({
    id: `p${r.n}`,
    slug: r.slug ?? r.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-"),
    name: r.name,
    category: r.category,
    tagline: r.tagline,
    description: r.description,
    details: DETAILS,
    fabric: FABRIC,
    price: r.price,
    compareAt: r.compareAt,
    images: r.images,
    colorImages: r.colorImages,
    rail: r.rail,
    model: r.model,
    featured: !!r.featured,
    isNew: r.isNew,
    active: true,
    lowStockThreshold: 3,
    variants: variants(String(r.n).padStart(2, "0"), r.colors, r.n),
    createdAt: now - r.n * 86400000,
  }));
}

export const DEFAULT_SITE_IMAGES: SiteImages = {
  hero: "/catalog/portada.webp",
  heroFocusX: 65,
  heroFocusY: 40,
  heroTint: true,
  manifesto: "/brand/bolsa.jpg",
};

export const DEFAULT_SIZE_GUIDE: Settings["sizeGuide"] = {
  intro: "AMOLÍ está diseñada para cuerpos reales. Usa esta tabla como referencia y, si estás entre dos tallas, elige la mayor para más comodidad.",
  note: "Medidas de referencia del cuerpo. ¿Dudas? Escríbenos por WhatsApp y te asesoramos.",
  rows: [
    { size: "XS", bust: "76–80", waist: "60–64", hip: "84–88" },
    { size: "S", bust: "80–86", waist: "64–70", hip: "88–94" },
    { size: "M", bust: "86–92", waist: "70–76", hip: "94–100" },
    { size: "L", bust: "92–98", waist: "76–82", hip: "100–106" },
    { size: "XL", bust: "98–106", waist: "82–90", hip: "106–114" },
  ],
};

export const DEFAULT_SETTINGS: Settings = {
  brandName: "AMOLÍ",
  whatsappNumber: "50600000000", // ← reemplazar por el número real en Admin → Ajustes
  instagram: "amoli.cr",
  email: "amoli.cr@outlook.com",
  shipping: { gamFee: 2500, restoFee: 3500, retiroFee: 0 },
  sinpeNumber: "0000-0000",
  sinpeName: "AMOLÍ Sportwear",
  bankAccount: "",
  promoBanner: {
    enabled: true,
    text: "Cambio de talla gratis en 7 días",
  },
  siteImages: DEFAULT_SITE_IMAGES,
  sizeGuide: DEFAULT_SIZE_GUIDE,
  returnPolicy:
    "Cambio de talla gratis dentro de 7 días naturales después de recibir tu pedido, con la prenda sin usar y con etiquetas. Si prefieres devolución, el costo del envío corre por tu cuenta.",
};

export const PROVINCES = [
  "San José",
  "Alajuela",
  "Cartago",
  "Heredia",
  "Guanacaste",
  "Puntarenas",
  "Limón",
];
