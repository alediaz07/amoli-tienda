export type Size = "XS" | "S" | "M" | "L" | "XL" | "2XL" | "3XL";
export const ALL_SIZES: Size[] = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export type Category = "sets" | "leggings" | "tops" | "enterizos" | "shorts" | "accesorios";
export const CATEGORIES: { id: Category; label: string; singular: string }[] = [
  { id: "sets", label: "Sets", singular: "Set" },
  { id: "leggings", label: "Leggings", singular: "Legging" },
  { id: "tops", label: "Tops y Camisas", singular: "Top" },
  { id: "enterizos", label: "Enterizos", singular: "Enterizo" },
  { id: "shorts", label: "Shorts", singular: "Short" },
  { id: "accesorios", label: "Accesorios", singular: "Accesorio" },
];

export interface Variant {
  id: string;
  size: Size;
  color: string; // nombre del color, ej. "Berry"
  colorHex: string;
  sku: string;
  stock: number;
  preorder?: boolean; // se puede pedir aunque stock = 0
}

export type SetPiece = "top" | "short" | "leggings";

export interface SetConfig {
  topIds: string[];
  shortIds: string[];
  leggingIds: string[];
  allowSeparate: boolean;
  specialPrice?: number;
  /** Compatibilidad temporal con configuraciones guardadas antes del set de tres piezas. */
  upperIds?: string[];
  lowerIds?: string[];
}

export interface PieceChoice {
  productId: string;
  variantId: string;
}

export interface SetSelection {
  top: PieceChoice;
  short: PieceChoice;
  leggings: PieceChoice;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  tagline: string;
  description: string;
  details: string[];
  fabric: string;
  price: number; // colones, precio único para todas las tallas
  compareAt?: number;
  /** URLs, data-URLs o "ph:#hex" (placeholder de color) */
  images: string[];
  /** Fotos por color (nombre del color → fotos). Si falta el color, se usa `images`. */
  colorImages?: Record<string, string[]>;
  /** Fotos de la prenda sola (idealmente PNG con fondo transparente) para el perchero virtual. */
  /** Foto de modelo recortada (PNG/WebP sin fondo) para el showcase del inicio. */
  model?: { front?: string; back?: string };
  rail?: { front?: string; back?: string; byColor?: Record<string, { front?: string; back?: string }> };
  featured: boolean;
  isNew?: boolean;
  active: boolean;
  lowStockThreshold: number;
  variants: Variant[];
  setConfig?: SetConfig;
  createdAt: number;
}

export type OrderStatus =
  | "pendiente"
  | "confirmado"
  | "pagado"
  | "enviado"
  | "entregado"
  | "cancelado";

export const ORDER_STATUSES: { id: OrderStatus; label: string }[] = [
  { id: "pendiente", label: "Pendiente" },
  { id: "confirmado", label: "Confirmado" },
  { id: "pagado", label: "Pagado" },
  { id: "enviado", label: "Enviado" },
  { id: "entregado", label: "Entregado" },
  { id: "cancelado", label: "Cancelado" },
];

export type DeliveryMethod = "gam" | "resto" | "retiro";
export type PaymentMethod = "sinpe" | "transferencia" | "contraentrega" | "efectivo" | "tarjeta";

export interface CustomerInfo {
  name: string;
  phone: string;
  email?: string;
  province: string;
  canton: string;
  address: string;
  notes?: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  size: Size;
  color: string;
  price: number;
  qty: number;
  image?: string;
  setSelection?: SetSelection;
  reservedQty?: number; // unidades físicas descontadas; pre-orden puede ser menor a qty
}

export interface Order {
  id: string;
  code: string; // AM-0001
  status: OrderStatus;
  customer: CustomerInfo;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  createdAt: number;
  internalNote?: string;
  stockReserved: boolean;
  /** "manual" = venta registrada a mano desde el panel. */
  source?: "tienda" | "manual";
  /** Dónde se hizo la venta (solo ventas manuales): feria, WhatsApp, Instagram… */
  channel?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  variantId: string;
  delta: number;
  reason: string;
  ts: number;
}

export interface ShippingSettings {
  gamFee: number;
  restoFee: number;
  retiroFee: number;
}

export interface SizeGuideRow {
  size: string;
  bust: string;
  waist: string;
  hip: string;
}

export interface SizeGuideSettings {
  intro: string;
  note: string;
  rows: SizeGuideRow[];
}

/** Imágenes de la portada y secciones: se pueden cambiar desde el panel sin tocar el diseño. */
export interface SiteImages {
  hero: string;
  heroFocusX: number; // 0-100
  heroFocusY: number; // 0-100
  heroTint: boolean; // tinte borgoña sobre la foto
  manifesto: string;
}

export interface Settings {
  brandName: string;
  whatsappNumber: string; // formato internacional sin +, ej. 50688888888
  instagram: string;
  email: string;
  shipping: ShippingSettings;
  sinpeNumber: string;
  sinpeName: string;
  bankAccount: string;
  promoBanner: { enabled: boolean; text: string };
  returnPolicy: string;
  sizeGuide: SizeGuideSettings;
  adminPasswordHash?: string;
  adminSalt?: string;
  siteImages: SiteImages;
}

export type EventName = "view_product" | "add_to_cart" | "checkout_whatsapp";
export interface AnalyticsEvent {
  id: string;
  name: EventName;
  productId?: string;
  ts: number;
}

