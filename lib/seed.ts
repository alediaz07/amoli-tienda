import type { Category, Product, Settings, SiteImages, Size, Variant } from "./types";

/** Colores de la colección (paleta del BrandKit + rosa de campaña). */
export const SEED_VERSION = 6;

export const COLORS = {
  Berry: "#4A0F22",
  Grape: "#765C88",
  Blanco: "#F4EFEA",
  Negro: "#141012",
  Rosa: "#E7B6C6",
  Beige: "#A48472",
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
  category: Category;
  tagline: string;
  description: string;
  price: number;
  compareAt?: number;
  colors: ColorName[];
  images: string[];
  rail?: Product["rail"];
  model?: Product["model"];
  featured?: boolean;
  isNew?: boolean;
}

const RAW: Raw[] = [
  {
    n: 1,
    name: "Set Élan",
    category: "sets",
    tagline: "Top + legging capri en Berry",
    description:
      "Nuestro set insignia: top de soporte medio con tirantes que se cruzan y legging capri de tiro alto. Se ve elegante en clase de pilates y también en el café de después.",
    price: 36500,
    compareAt: 42000,
    colors: ["Berry", "Grape", "Negro"],
    images: ["/brand/set-borgona.jpg", "/brand/tela-logo.jpg"],
    rail: { byColor: { Berry: { front: "/brand/rail/set-elan-berry-front.png" } } },
    model: { front: "/brand/models/set-elan.webp" },
    featured: true,
  },
  {
    n: 2,
    name: "Set Rosé",
    category: "sets",
    tagline: "Top de espalda cruzada + legging tiro alto",
    description:
      "Rosa suave, espalda al descubierto y un legging que define sin apretar. El set favorito para mañanas de yoga y tardes de brunch.",
    price: 36500,
    colors: ["Rosa", "Blanco", "Beige"],
    images: ["/brand/top-rosa.jpg", "/brand/estrella-cuero.jpg"],
    model: { front: "/brand/models/set-rose.webp" },
    featured: true,
    isNew: true,
  },
  {
    n: 3,
    name: "Enterizo Aura",
    category: "enterizos",
    tagline: "Enterizo corto manga larga, espalda abierta",
    description:
      "Una sola pieza, cero esfuerzo. Manga larga con agujero para el pulgar, short integrado y espalda abierta con el detalle de estrella en oro rosa.",
    price: 29500,
    colors: ["Berry", "Blanco", "Grape", "Negro"],
    images: ["/brand/enterizo.jpg", "/brand/tela-logo.jpg"],
    model: { front: "/brand/models/enterizo-front.webp", back: "/brand/models/enterizo-back.webp" },
    rail: {
      byColor: Object.fromEntries(
        ["Berry", "Grape", "Negro", "Blanco"].map((c) => [
          c,
          { front: `/brand/rail/enterizo-${c.toLowerCase()}-front.png`, back: `/brand/rail/enterizo-${c.toLowerCase()}-back.png` },
        ]),
      ),
    },
    featured: true,
    isNew: true,
  },
  {
    n: 4,
    name: "Legging Luna",
    category: "leggings",
    tagline: "Tiro alto, efecto segunda piel",
    description:
      "Nuestro legging esencial. Cintura alta que sostiene, tela que no se transparenta al agacharte y ajuste cómodo para todo tipo de cuerpo.",
    price: 23500,
    colors: ["Berry", "Negro", "Grape", "Beige"],
    images: ["ph:#4A0F22", "/brand/estrella-cuero.jpg"],
    featured: true,
  },
  {
    n: 5,
    name: "Legging Sol",
    category: "leggings",
    tagline: "Cintura ancha con contorno",
    description:
      "Con cintura ancha que estiliza y costura trasera que realza. Ideal para entrenamientos de impacto medio y para el día a día.",
    price: 25500,
    colors: ["Negro", "Rosa", "Blanco"],
    images: ["ph:#141012"],
  },
  {
    n: 6,
    name: "Capri Marea",
    category: "leggings",
    tagline: "Largo capri, súper cómodo",
    description:
      "Largo a media pantorrilla, perfecto para el clima costarricense. Cintura sin costuras que no se enrolla.",
    price: 21500,
    colors: ["Berry", "Negro", "Beige"],
    images: ["ph:#6B3F5E"],
  },
  {
    n: 7,
    name: "Top Estela",
    category: "tops",
    tagline: "Bra de soporte medio",
    description:
      "Copas removibles, banda ancha y tirantes anchos para máxima comodidad. Lleva bordada nuestra estrella de oro rosa.",
    price: 17500,
    colors: ["Berry", "Rosa", "Blanco", "Negro"],
    images: ["/brand/tela-logo.jpg", "ph:#E7B6C6"],
    featured: true,
  },
  {
    n: 8,
    name: "Top Brisa",
    category: "tops",
    tagline: "Top con espalda cruzada",
    description:
      "Tirantes finos que se cruzan en la espalda, banda elástica y ajuste que abraza. Se ve tan bien solo como debajo de una chaqueta.",
    price: 18500,
    colors: ["Rosa", "Grape", "Negro"],
    images: ["/brand/top-rosa.jpg"],
    isNew: true,
  },
  {
    n: 9,
    name: "Short Viento",
    category: "shorts",
    tagline: "Biker short de tiro alto",
    description:
      "Nuestra entrada perfecta a AMOLÍ. Biker short de tiro alto que no se sube, con bolsillo lateral oculto para tu llave o tarjeta.",
    price: 18000,
    colors: ["Berry", "Negro", "Beige", "Rosa"],
    images: ["ph:#A48472"],
  },
  {
    n: 11,
    name: "Mangas Halo",
    category: "accesorios",
    tagline: "Mangas largas de compresión para combinar",
    description:
      "Mangas largas sin costuras que se combinan con cualquier top. Protegen del sol, abrigan en el estudio y completan tu outfit.",
    price: 9500,
    colors: ["Berry", "Negro", "Blanco", "Rosa"],
    images: ["ph:#4A0F22"],
  },
  {
    n: 12,
    name: "Biker Duna",
    category: "shorts",
    tagline: "Biker largo hasta media pierna",
    description: "Un biker más largo que cubre y estiliza. Cintura alta que sostiene y tela que no se transparenta.",
    price: 19500,
    colors: ["Berry", "Negro", "Beige", "Blanco"],
    images: ["ph:#A48472"],
  },
  {
    n: 13,
    name: "Top Sol",
    category: "tops",
    tagline: "Top largo con cobertura hasta la cintura",
    description: "Más cobertura que un bra, con el mismo soporte medio. Ideal para clases de pilates y para usar solo.",
    price: 19500,
    colors: ["Berry", "Blanco", "Negro", "Beige"],
    images: ["ph:#4A0F22"],
  },
  {
    n: 14,
    name: "Mangas Luz",
    category: "accesorios",
    tagline: "Mangas cortas de compresión",
    description: "Mangas cortas sin costuras para combinar con cualquier top. Ligeras y suaves.",
    price: 7500,
    colors: ["Berry", "Negro", "Blanco", "Rosa"],
    images: ["ph:#141012"],
  },
  {
    n: 15,
    name: "Gorra Amolí",
    category: "accesorios",
    tagline: "Gorra clásica con estrella en oro rosa",
    description: "Gorra de seis paneles, ligera y ajustable, con la estrella AMOLÍ bordada al frente.",
    price: 12500,
    colors: ["Berry", "Negro", "Blanco", "Beige"],
    images: ["ph:#4A0F22"],
  },
  {
    n: 16,
    name: "Visera Sol",
    category: "accesorios",
    tagline: "Visera deportiva abierta",
    description: "Visera abierta que protege del sol y deja respirar. Perfecta para correr y para el día a día.",
    price: 9500,
    colors: ["Rosa", "Negro", "Blanco", "Berry"],
    images: ["ph:#E7B6C6"],
  },
  {
    n: 17,
    name: "Bucket Brisa",
    category: "accesorios",
    tagline: "Sombrero bucket de ala corta",
    description: "Sombrero tipo bucket liviano, plegable y con ala corta. Un toque de estilo para la playa y la ciudad.",
    price: 13500,
    colors: ["Beige", "Negro", "Berry", "Blanco"],
    images: ["ph:#A48472"],
  },
  {
    n: 10,
    name: "Short Alba",
    category: "shorts",
    tagline: "Short ligero para correr",
    description:
      "Ligero, con forro interior y elástico suave. Para caminatas al amanecer, running y días de calor.",
    price: 19500,
    colors: ["Negro", "Grape"],
    images: ["ph:#141012"],
  },
];

export function buildSeedProducts(): Product[] {
  const now = Date.now();
  return RAW.map((r) => ({
    id: `p${r.n}`,
    slug: r.name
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
  hero: "/brand/set-borgona.jpg",
  heroFocusX: 62,
  heroFocusY: 18,
  heroTint: true,
  manifesto: "/brand/bolsa.jpg",
};

export const DEFAULT_SETTINGS: Settings = {
  brandName: "AMOLÍ",
  whatsappNumber: "50600000000", // ← reemplazar por el número real en Admin → Ajustes
  instagram: "amoli.cr",
  email: "amoli.cr@outlook.com",
  shipping: { gamFee: 2500, restoFee: 3500, retiroFee: 0, freeThreshold: 35000 },
  sinpeNumber: "0000-0000",
  sinpeName: "AMOLÍ Sportwear",
  bankAccount: "",
  promoBanner: {
    enabled: true,
    text: "Envío gratis en compras desde ₡35 000 · Cambio de talla gratis en 7 días",
  },
  siteImages: DEFAULT_SITE_IMAGES,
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
