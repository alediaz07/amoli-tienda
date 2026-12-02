import { describe, expect, it } from "vitest";
import { applyChanges, planReservation } from "../data/stock";
import { StockError } from "../data/repository";
import { colones } from "../format";
import { remainingForFree, shippingFor, totalsFor } from "../pricing";
import { buildSeedProducts, DEFAULT_SETTINGS } from "../seed";
import type { Order } from "../types";
import { buildOrderMessage, cleanPhone, whatsappUrl } from "../whatsapp";

const cfg = DEFAULT_SETTINGS.shipping;

describe("pricing", () => {
  it("cobra ₡2 500 en GAM bajo el umbral", () => {
    expect(shippingFor(20000, "gam", cfg)).toBe(2500);
  });
  it("envío gratis desde ₡35 000", () => {
    expect(shippingFor(35000, "gam", cfg)).toBe(0);
    expect(shippingFor(34999, "gam", cfg)).toBe(2500);
    expect(shippingFor(40000, "resto", cfg)).toBe(0);
  });
  it("retiro usa su tarifa y carrito vacío no cobra", () => {
    expect(shippingFor(10000, "retiro", cfg)).toBe(0);
    expect(shippingFor(0, "gam", cfg)).toBe(0);
  });
  it("totales y faltante para envío gratis", () => {
    const t = totalsFor([{ price: 17500, qty: 2 }], "gam", cfg);
    expect(t).toEqual({ subtotal: 35000, shipping: 0, total: 35000 });
    expect(remainingForFree(30000, cfg)).toBe(5000);
    expect(remainingForFree(50000, cfg)).toBe(0);
  });
  it("formatea colones", () => {
    expect(colones(27500)).toMatch(/^₡27.500$|^₡27 500$/);
    // Sin redondeo: los céntimos se conservan tal cual se definen.
    expect(colones(12345.5)).toMatch(/^₡12.345,50?$|^₡12 345,5$/);
    expect(colones(12345.5)).not.toMatch(/12.346/);
    expect(colones(0.1 + 0.2)).toBe("₡0,3");
  });
});

describe("stock", () => {
  const products = buildSeedProducts();
  const p = products[0];
  const v = p.variants[0];
  const item = {
    productId: p.id,
    variantId: v.id,
    name: p.name,
    size: v.size,
    color: v.color,
    price: p.price,
    qty: 2,
  };

  it("reserva y descuenta", () => {
    const changes = planReservation(products, [item]);
    const after = applyChanges(products, changes);
    expect(after[0].variants[0].stock).toBe(v.stock - 2);
  });
  it("rechaza si no alcanza", () => {
    expect(() => planReservation(products, [{ ...item, qty: v.stock + 1 }])).toThrow(StockError);
  });
  it("permite preventa sin stock", () => {
    const pre = products.map((x) => ({
      ...x,
      variants: x.variants.map((y) => ({ ...y, stock: 0, preorder: true })),
    }));
    expect(() => planReservation(pre, [item])).not.toThrow();
  });
  it("nunca deja stock negativo", () => {
    const after = applyChanges(products, [{ productId: p.id, variantId: v.id, delta: -999 }]);
    expect(after[0].variants[0].stock).toBe(0);
  });
});

describe("whatsapp", () => {
  const order: Order = {
    id: "o1",
    code: "AM-0001",
    status: "pendiente",
    customer: {
      name: "Sofía Rojas",
      phone: "8888-1234",
      province: "San José",
      canton: "Escazú",
      address: "Calle 1",
    },
    delivery: "gam",
    payment: "sinpe",
    items: [{ productId: "p1", variantId: "v", name: "Set Élan", size: "M", color: "Berry", price: 36500, qty: 1 }],
    subtotal: 36500,
    shipping: 0,
    total: 36500,
    createdAt: 0,
    stockReserved: true,
  };
  it("arma mensaje con código, ítems y total", () => {
    const m = buildOrderMessage(order);
    expect(m).toContain("AM-0001");
    expect(m).toContain("Set Élan");
    expect(m).toContain("talla M");
    expect(m).toContain("Envío: ₡0");
  });
  it("normaliza teléfonos de CR y codifica la URL", () => {
    expect(cleanPhone("8888-1234")).toBe("50688881234");
    expect(cleanPhone("+506 8888 1234")).toBe("50688881234");
    const url = whatsappUrl("50688881234", "hola mundo\n✨");
    expect(url.startsWith("https://wa.me/50688881234?text=")).toBe(true);
    expect(url).toContain("hola%20mundo%0A");
  });
});
