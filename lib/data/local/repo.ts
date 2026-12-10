import { uid } from "../../format";
import { buildSeedProducts, DEFAULT_SETTINGS, SEED_VERSION } from "../../seed";
import type {
  AnalyticsEvent,
  EventName,
  Order,
  OrderStatus,
  Product,
  Settings,
  StockMovement,
} from "../../types";
import { StockError, type ManualSaleInput, type NewOrderInput, type Repo } from "../repository";
import { applyChanges, planReservation } from "../stock";
import * as idb from "./idb";
import { isCatalogPreview } from "../preview-mode";
import { fetchPreviewCatalog } from "../preview-catalog";

interface MetaDoc<T = unknown> {
  id: string;
  value: T;
}

const CHANNEL = isCatalogPreview ? "amoli-preview-data" : "amoli-data";

class LocalRepo implements Repo {
  private listeners = new Set<() => void>();
  private channel: BroadcastChannel | null = null;
  private ready: Promise<void> | null = null;

  constructor() {
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(CHANNEL);
      this.channel.onmessage = () => this.emit();
    }
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
  private changed() {
    this.emit();
    this.channel?.postMessage("changed");
  }

  /** Siembra el catálogo demo la primera vez. */
  private init(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        if (isCatalogPreview) {
          const synced = await idb.get<MetaDoc<number>>("meta", "previewSyncedAt");
          if (!synced) {
            const catalog = await fetchPreviewCatalog();
            await idb.writePreviewCatalog(catalog.products, catalog.settings);
          }
          return;
        }
        const seeded = await idb.get<MetaDoc<boolean>>("meta", "seeded");
        if (!seeded) {
          await idb.putMany("products", buildSeedProducts());
          await idb.put("meta", { id: "settings", value: DEFAULT_SETTINGS });
          await idb.put("meta", { id: "seeded", value: true });
          await idb.put("meta", { id: "seedVersion", value: SEED_VERSION });
        } else {
          // Actualiza solo los productos demo (p1…p10) con campos nuevos, sin tocar productos creados por la dueña
          const ver = await idb.get<MetaDoc<number>>("meta", "seedVersion");
          if ((ver?.value ?? 1) < SEED_VERSION) {
            const current = await idb.getAll<Product>("products");
            const fresh = buildSeedProducts();
            const merged: Product[] = [];
            for (const f of fresh) {
              const cur = current.find((c) => c.id === f.id);
              if (!cur) { if (["p11", "p12", "p13", "p14", "p15", "p16", "p17"].includes(f.id)) merged.push(f); continue; }
              // v8: corrige nombres y precios del catálogo de prueba sin alterar stock ni imágenes.
              const catalogCorrection = (ver?.value ?? 1) < 8 && ["p2", "p3", "p4"].includes(f.id);
              const nameCorrection = (ver?.value ?? 1) < 9 && f.id === "p3" && cur.name !== f.name;
              if (!(f.rail || f.model) && !catalogCorrection && !nameCorrection) continue;
              merged.push({
                ...cur,
                ...(catalogCorrection ? { name: f.name, price: f.price } : nameCorrection ? { name: f.name } : {}),
                rail: cur.rail ?? f.rail,
                model: cur.model ?? f.model,
                variants: cur.variants.map((v) => (v.color === "Grape" ? { ...v, colorHex: f.variants.find((x) => x.color === "Grape")?.colorHex ?? v.colorHex } : v)),
              });
            }
            if (merged.length) await idb.putMany("products", merged);
            await idb.put("meta", { id: "seedVersion", value: SEED_VERSION });
          }
        }
      })().catch(error => { this.ready = null; throw error; });
    }
    return this.ready;
  }

  subscribe(cb: () => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  async listProducts() {
    await this.init();
    const all = await idb.getAll<Product>("products");
    return all.sort((a, b) => a.createdAt - b.createdAt);
  }
  async saveProduct(p: Product) {
    await this.init();
    await idb.put("products", p);
    this.changed();
  }
  async deleteProduct(id: string) {
    await this.init();
    await idb.del("products", id);
    this.changed();
  }

  async adjustStock(productId: string, variantId: string, delta: number, reason: string) {
    await this.init();
    const products = await idb.getAll<Product>("products");
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    const [updated] = applyChanges([p], [{ productId, variantId, delta }]);
    await idb.put("products", updated);
    await idb.put<StockMovement>("movements", {
      id: uid("m"),
      productId,
      variantId,
      delta,
      reason,
      ts: Date.now(),
    });
    this.changed();
  }
  async listMovements() {
    await this.init();
    return (await idb.getAll<StockMovement>("movements")).sort((a, b) => b.ts - a.ts);
  }

  private async nextCode(): Promise<string> {
    const doc = await idb.get<MetaDoc<number>>("meta", "orderCounter");
    const n = (doc?.value ?? 0) + 1;
    await idb.put("meta", { id: "orderCounter", value: n });
    return `AM-${String(n).padStart(4, "0")}`;
  }

  async createOrder(input: NewOrderInput): Promise<Order> {
    await this.init();
    if (!input.items.length) throw new StockError("El carrito está vacío.");
    const products = await idb.getAll<Product>("products");
    const changes = planReservation(products, input.items); // lanza si no hay stock
    const updated = applyChanges(products, changes).filter((p) =>
      changes.some((c) => c.productId === p.id),
    );
    await idb.putMany("products", updated);

    const code = await this.nextCode();
    const subtotal = input.items.reduce((s, i) => s + i.price * i.qty, 0);
    const order: Order = {
      id: uid("o"),
      code,
      status: "pendiente",
      customer: input.customer,
      delivery: input.delivery,
      payment: input.payment,
      items: input.items,
      subtotal,
      shipping: input.shipping,
      total: subtotal + input.shipping,
      createdAt: Date.now(),
      stockReserved: true,
    };
    await idb.put("orders", order);
    const now = Date.now();
    await idb.putMany<StockMovement>(
      "movements",
      changes.map((c) => ({
        id: uid("m"),
        productId: c.productId,
        variantId: c.variantId,
        delta: c.delta,
        reason: `Pedido ${code}`,
        ts: now,
      })),
    );
    this.changed();
    return order;
  }

  async listOrders() {
    await this.init();
    return (await idb.getAll<Order>("orders")).sort((a, b) => b.createdAt - a.createdAt);
  }

  async createManualSale(input: ManualSaleInput): Promise<Order> {
    const order = await this.createOrder({
      customer: { name: input.customerName?.trim() || "Venta en tienda", phone: input.customerPhone?.trim() ?? "", province: "", canton: "", address: "" },
      delivery: "retiro",
      payment: input.payment,
      items: input.items,
      shipping: 0,
    });
    const subtotal = input.items.reduce((s, i) => s + i.price * i.qty, 0);
    const final: Order = {
      ...order,
      subtotal,
      total: subtotal,
      status: input.status,
      createdAt: input.date ?? order.createdAt,
      source: "manual",
      channel: input.channel,
      internalNote: input.note?.trim() || undefined,
    };
    await idb.put("orders", final);
    this.changed();
    return final;
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    await this.init();
    const order = await idb.get<Order>("orders", id);
    if (!order || order.status === status) return;
    if (order.status === "cancelado") {
      throw new StockError("Un pedido cancelado no se puede reactivar. Crea uno nuevo.");
    }
    if (status === "cancelado" && order.stockReserved) {
      // Reponer stock
      const products = await idb.getAll<Product>("products");
      const changes = order.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        delta: i.qty,
      }));
      const updated = applyChanges(products, changes).filter((p) =>
        changes.some((c) => c.productId === p.id),
      );
      await idb.putMany("products", updated);
      const now = Date.now();
      await idb.putMany<StockMovement>(
        "movements",
        changes.map((c) => ({
          id: uid("m"),
          ...c,
          reason: `Cancelación ${order.code}`,
          ts: now,
        })),
      );
      order.stockReserved = false;
    }
    order.status = status;
    await idb.put("orders", order);
    this.changed();
  }

  async saveOrderNote(id: string, note: string) {
    await this.init();
    const order = await idb.get<Order>("orders", id);
    if (!order) return;
    await idb.put("orders", { ...order, internalNote: note });
    this.changed();
  }

  async getSettings(): Promise<Settings> {
    await this.init();
    const doc = await idb.get<MetaDoc<Settings>>("meta", "settings");
    return { ...DEFAULT_SETTINGS, ...(doc?.value ?? {}) };
  }
  async saveSettings(s: Settings) {
    await this.init();
    await idb.put("meta", { id: "settings", value: s });
    this.changed();
  }

  async track(name: EventName, productId?: string) {
    await this.init();
    await idb.put<AnalyticsEvent>("events", { id: uid("e"), name, productId, ts: Date.now() });
  }
  async listEvents() {
    await this.init();
    return idb.getAll<AnalyticsEvent>("events");
  }

  async exportAll() {
    await this.init();
    const settings = await this.getSettings();
    const { adminPasswordHash: _h, adminSalt: _s, ...safeSettings } = settings;
    void _h;
    void _s;
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        products: await idb.getAll("products"),
        orders: await idb.getAll("orders"),
        movements: await idb.getAll("movements"),
        settings: safeSettings,
      },
      null,
      2,
    );
  }

  async importAll(json: string) {
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.products)) throw new Error("Archivo inválido.");
    await this.init();
    await idb.clear("products");
    await idb.putMany("products", data.products);
    if (Array.isArray(data.orders)) {
      await idb.clear("orders");
      await idb.putMany("orders", data.orders);
    }
    if (Array.isArray(data.movements)) {
      await idb.clear("movements");
      await idb.putMany("movements", data.movements);
    }
    if (data.settings) {
      const current = await this.getSettings();
      await idb.put("meta", {
        id: "settings",
        value: {
          ...DEFAULT_SETTINGS,
          ...data.settings,
          adminPasswordHash: current.adminPasswordHash,
          adminSalt: current.adminSalt,
        },
      });
    }
    this.changed();
  }

  async syncPreviewCatalog() {
    if (!isCatalogPreview) throw new Error("Solo disponible en desarrollo.");
    await this.init();
    const current = await this.getSettings();
    const catalog = await fetchPreviewCatalog();
    await idb.writePreviewCatalog(catalog.products, {
      ...catalog.settings, adminPasswordHash: current.adminPasswordHash, adminSalt: current.adminSalt,
    });
    this.changed();
  }

  async resetDemo() {
    await this.init();
    if (isCatalogPreview) throw new Error("Usa Sincronizar catálogo para actualizar la copia de prueba.");
    const current = await this.getSettings();
    for (const s of ["products", "orders", "movements", "events"] as const) await idb.clear(s);
    await idb.putMany("products", buildSeedProducts());
    await idb.put("meta", {
      id: "settings",
      value: {
        ...DEFAULT_SETTINGS,
        adminPasswordHash: current.adminPasswordHash,
        adminSalt: current.adminSalt,
      },
    });
    await idb.put("meta", { id: "orderCounter", value: 0 });
    this.changed();
  }
}

let instance: LocalRepo | null = null;
export function getLocalRepo(): Repo {
  if (!instance) instance = new LocalRepo();
  return instance;
}

export async function syncLocalPreviewCatalog() {
  if (!isCatalogPreview) throw new Error("Solo disponible en desarrollo.");
  getLocalRepo();
  await instance!.syncPreviewCatalog();
}
