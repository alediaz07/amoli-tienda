import { uid } from "../../format";
import { buildSeedProducts, DEFAULT_SETTINGS } from "../../seed";
import type { AnalyticsEvent, EventName, Order, OrderStatus, Product, Settings, StockMovement } from "../../types";
import { StockError, type ManualSaleInput, type NewOrderInput, type Repo } from "../repository";
import { getSupabase } from "./client";

/** Quita lo que solo existía para el acceso local de desarrollo. */
function cleanSettings(s: Settings): Settings {
  const { adminPasswordHash: _h, adminSalt: _s, ...rest } = s;
  void _h;
  void _s;
  return rest;
}

class SupabaseRepo implements Repo {
  private listeners = new Set<() => void>();
  private sub = false;
  private seeding: Promise<void> | null = null;

  private get db() {
    return getSupabase();
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  subscribe(cb: () => void) {
    this.listeners.add(cb);
    if (!this.sub && typeof window !== "undefined") {
      this.sub = true;
      this.db
        .channel("amoli-data")
        .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => this.emit())
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => this.emit())
        .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, () => this.emit())
        .subscribe();
    }
    return () => this.listeners.delete(cb);
  }

  /** Primera vez: la dueña (con sesión) siembra el catálogo demo si la base está vacía. */
  async seedIfEmpty(): Promise<void> {
    if (!this.seeding) {
      this.seeding = (async () => {
        const { count, error } = await this.db.from("products").select("id", { count: "exact", head: true });
        if (error || (count ?? 0) > 0) return;
        const prods = buildSeedProducts();
        await this.db.from("products").upsert(prods.map((p) => ({ id: p.id, data: p, created_at: p.createdAt })));
        await this.db.from("settings").upsert({ id: "main", data: cleanSettings(DEFAULT_SETTINGS) });
        this.emit();
      })();
    }
    return this.seeding;
  }

  async listProducts() {
    const { data, error } = await this.db.from("products").select("id,data,created_at").order("created_at");
    if (error) throw error;
    return (data ?? []).map((r) => ({ ...(r.data as Product), id: r.id }));
  }
  async listStorefrontProducts(): Promise<Product[]> {
    const { data, error } = await this.db.from("products")
      .select("id,slug:data->slug,name:data->name,category:data->category,tagline:data->tagline,description:data->description,details:data->details,fabric:data->fabric,price:data->price,compareAt:data->compareAt,images:data->images,colorImages:data->colorImages,rail:data->rail,featured:data->featured,isNew:data->isNew,active:data->active,lowStockThreshold:data->lowStockThreshold,variants:data->variants,setConfig:data->setConfig,createdAt:data->createdAt")
      .order("created_at");
    if (error) throw error;
    return (data ?? []) as unknown as Product[];
  }

  async saveProduct(p: Product) {
    const { error } = await this.db.from("products").upsert({ id: p.id, data: p, created_at: p.createdAt });
    if (error) throw error;
    this.emit();
  }
  async deleteProduct(id: string) {
    const { error } = await this.db.from("products").delete().eq("id", id);
    if (error) throw error;
    this.emit();
  }

  async adjustStock(productId: string, variantId: string, delta: number, reason: string) {
    const { error } = await this.db.rpc("adjust_stock", { p_product: productId, p_variant: variantId, p_delta: delta, p_reason: reason });
    if (error) throw error;
    this.emit();
  }
  async listMovements() {
    const { data, error } = await this.db.from("movements").select("id,data,ts").order("ts", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({ ...(r.data as StockMovement), id: r.id, ts: r.ts }));
  }

  async createOrder(input: NewOrderInput): Promise<Order> {
    if (!input.items.length) throw new StockError("El carrito está vacío.");
    const { data, error } = await this.db.rpc("create_order", {
      p_customer: input.customer,
      p_delivery: input.delivery,
      p_payment: input.payment,
      p_items: input.items,
      p_shipping: input.shipping,
    });
    if (error) throw new StockError(error.message);
    this.emit();
    return data as Order;
  }
  async createManualSale(input: ManualSaleInput): Promise<Order> {
    // El RPC valida y descuenta el stock; luego se ajustan precios, estado, canal y fecha.
    const order = await this.createOrder({
      customer: { name: input.customerName?.trim() || "Venta en tienda", phone: input.customerPhone?.trim() ?? "", province: "", canton: "", address: "" },
      delivery: "retiro",
      payment: input.payment,
      items: input.items,
      shipping: 0,
    });
    const subtotal = input.items.reduce((s, i) => s + i.price * i.qty, 0);
    const createdAt = input.date ?? order.createdAt;
    const final: Order = {
      ...order,
      items: order.items.map((it, k) => ({ ...it, price: input.items[k]?.price ?? it.price })),
      subtotal,
      total: subtotal,
      status: input.status,
      createdAt,
      source: "manual",
      channel: input.channel,
      internalNote: input.note?.trim() || undefined,
    };
    const { error } = await this.db.from("orders").update({ data: final, created_at: createdAt }).eq("id", order.id);
    if (error) throw error;
    this.emit();
    return final;
  }
  async listOrders() {
    const { data, error } = await this.db.from("orders").select("id,data,created_at").order("created_at", { ascending: false });
    if (error) return []; // sin sesión de la dueña no hay acceso a pedidos
    return (data ?? []).map((r) => ({ ...(r.data as Order), id: r.id }));
  }
  async updateOrderStatus(id: string, status: OrderStatus) {
    const { data, error } = await this.db.from("orders").select("data").eq("id", id).single();
    if (error || !data) throw error ?? new Error("Pedido no encontrado.");
    const order = data.data as Order;
    if (order.status === status) return;
    if (order.status === "cancelado") throw new StockError("Un pedido cancelado no se puede reactivar. Crea uno nuevo.");
    if (status === "cancelado" && order.stockReserved) {
      for (const i of order.items) {
        if ((i.reservedQty ?? i.qty) > 0) await this.adjustStock(i.productId, i.variantId, i.reservedQty ?? i.qty, `Cancelación ${order.code}`);
      }
      order.stockReserved = false;
    }
    order.status = status;
    const { error: e2 } = await this.db.from("orders").update({ data: order }).eq("id", id);
    if (e2) throw e2;
    this.emit();
  }
  async saveOrderNote(id: string, note: string) {
    const { data } = await this.db.from("orders").select("data").eq("id", id).single();
    if (!data) return;
    await this.db.from("orders").update({ data: { ...(data.data as Order), internalNote: note } }).eq("id", id);
    this.emit();
  }

  async getSettings(): Promise<Settings> {
    const { data } = await this.db.from("settings").select("data").eq("id", "main").maybeSingle();
    return { ...DEFAULT_SETTINGS, ...((data?.data as Settings | undefined) ?? {}) };
  }
  async saveSettings(s: Settings) {
    const { error } = await this.db.from("settings").upsert({ id: "main", data: cleanSettings(s) });
    if (error) throw error;
    this.emit();
  }

  async track(name: EventName, productId?: string) {
    const id = uid("e");
    const ts = Date.now();
    await this.db.from("events").insert({ id, data: { id, name, productId, ts }, ts });
  }
  async listEvents() {
    const { data, error } = await this.db.from("events").select("id,data,ts");
    if (error) return [];
    return (data ?? []).map((r) => ({ ...(r.data as AnalyticsEvent), id: r.id }));
  }

  async exportAll() {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        products: await this.listProducts(),
        orders: await this.listOrders(),
        movements: await this.listMovements(),
        settings: cleanSettings(await this.getSettings()),
      },
      null,
      2,
    );
  }

  async importAll(json: string) {
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.products)) throw new Error("Archivo inválido.");
    const ok = <T,>(r: { error: T | null }) => {
      if (r.error) throw r.error;
    };
    ok(await this.db.from("products").upsert((data.products as Product[]).map((p) => ({ id: p.id, data: p, created_at: p.createdAt }))));
    if (Array.isArray(data.orders)) {
      ok(await this.db.from("orders").upsert((data.orders as Order[]).map((o) => ({ id: o.id, code: o.code, data: o, created_at: o.createdAt }))));
    }
    if (Array.isArray(data.movements)) {
      ok(await this.db.from("movements").upsert((data.movements as StockMovement[]).map((m) => ({ id: m.id, data: m, ts: m.ts }))));
    }
    if (data.settings) await this.saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    this.emit();
  }

  async resetDemo() {
    for (const t of ["products", "orders", "movements", "events"] as const) {
      const { error } = await this.db.from(t).delete().neq("id", "");
      if (error) throw error;
    }
    this.seeding = null;
    await this.seedIfEmpty();
    this.emit();
  }
}

let instance: SupabaseRepo | null = null;
export function getSupabaseRepo(): SupabaseRepo {
  if (!instance) instance = new SupabaseRepo();
  return instance;
}

