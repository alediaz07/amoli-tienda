import type {
  AnalyticsEvent,
  CustomerInfo,
  DeliveryMethod,
  EventName,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Settings,
  StockMovement,
} from "../types";

export interface NewOrderInput {
  customer: CustomerInfo;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  items: OrderItem[];
  shipping: number;
}

/**
 * Contrato único de acceso a datos. Hoy lo cumple la implementación local
 * (IndexedDB); al despegar se agrega `supabase/` con el mismo contrato y se
 * elige con NEXT_PUBLIC_DATA_BACKEND=supabase sin tocar las pantallas.
 */
export interface Repo {
  // Catálogo
  listProducts(): Promise<Product[]>;
  saveProduct(p: Product): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  // Inventario
  adjustStock(productId: string, variantId: string, delta: number, reason: string): Promise<void>;
  listMovements(): Promise<StockMovement[]>;
  // Pedidos
  createOrder(input: NewOrderInput): Promise<Order>;
  listOrders(): Promise<Order[]>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<void>;
  saveOrderNote(id: string, note: string): Promise<void>;
  // Ajustes
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  // Métricas
  track(name: EventName, productId?: string): Promise<void>;
  listEvents(): Promise<AnalyticsEvent[]>;
  // Utilidades
  exportAll(): Promise<string>;
  importAll(json: string): Promise<void>;
  resetDemo(): Promise<void>;
  subscribe(cb: () => void): () => void;
}

export class StockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StockError";
  }
}
