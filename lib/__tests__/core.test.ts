import { describe, expect, it } from "vitest";
import { applyChanges, planReservation } from "../data/stock";
import { StockError } from "../data/repository";
import { colones } from "../format";
import { shippingFor, totalsFor } from "../pricing";
import { buildSeedProducts, DEFAULT_SETTINGS } from "../seed";
import type { Order } from "../types";
import { buildOrderMessage, cleanPhone, whatsappUrl } from "../whatsapp";

const cfg = DEFAULT_SETTINGS.shipping;

describe("pricing", () => {
  it("cobra ₡2 500 en GAM", () => {
    expect(shippingFor(20000, "gam", cfg)).toBe(2500);
  });
  it("cobra la tarifa por zona sin importar el subtotal", () => {
    for (const subtotal of [1000, 34999, 35000, 40000, 100000]) {
      expect(shippingFor(subtotal, "gam", cfg)).toBe(2500);
      expect(shippingFor(subtotal, "resto", cfg)).toBe(3500);
    }
  });
  it("respeta tarifas personalizadas y ajustes anteriores", () => {
    const custom = { ...cfg, gamFee: 1800, restoFee: 4000, retiroFee: 500, freeThreshold: 35000 };
    expect(shippingFor(40000, "gam", custom)).toBe(1800);
    expect(shippingFor(40000, "resto", custom)).toBe(4000);
    expect(shippingFor(40000, "retiro", custom)).toBe(500);
  });
  it("retiro usa su tarifa y carrito vacío no cobra", () => {
    expect(shippingFor(10000, "retiro", cfg)).toBe(0);
    expect(shippingFor(0, "gam", cfg)).toBe(0);
  });
  it("incluye la tarifa en el total del pedido", () => {
    const lines = [{ price: 17500, qty: 2 }];
    expect(totalsFor(lines, "gam", cfg)).toEqual({ subtotal: 35000, shipping: 2500, total: 37500 });
    expect(totalsFor(lines, "resto", cfg)).toEqual({ subtotal: 35000, shipping: 3500, total: 38500 });
  });
  it("formatea colones", () => {
    expect(colones(27500)).toMatch(/^₡27.500$|^₡27 500$/);
    // Sin redondeo: los céntimos se conservan tal cual se definen.
    expect(colones(12345.5)).toMatch(/^₡12.345,50?$|^₡12 345,5$/);
    expect(colones(12345.5)).not.toMatch(/12.346/);
    expect(colones(0.1 + 0.2)).toBe("₡0,3");
  });
});

describe("catalogo", () => {
  it("usa nombres y precios corregidos en colones completos", () => {
    const products = buildSeedProducts();
    for (const [id, name, price, display] of [
      ["p2", "Enterizo Olivia", 38500, "₡38.500"],
      ["p3", "Enterizo Siren", 27990, "₡27.990"],
      ["p4", "Mangas Lux", 15990, "₡15.990"],
    ] as const) {
      const product = products.find((p) => p.id === id);
      expect(product).toMatchObject({ name, price });
      expect(colones(price)).toBe(display);
    }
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
    shipping: 2500,
    total: 39000,
    createdAt: 0,
    stockReserved: true,
  };
  it("arma mensaje con código, ítems y total", () => {
    const m = buildOrderMessage(order);
    expect(m).toContain("AM-0001");
    expect(m).toContain("Set Élan");
    expect(m).toContain("talla M");
    expect(m).toContain(`Envío: ${colones(2500)}`);
    expect(m).toContain(colones(39000));
  });
  it("normaliza teléfonos de CR y codifica la URL", () => {
    expect(cleanPhone("8888-1234")).toBe("50688881234");
    expect(cleanPhone("+506 8888 1234")).toBe("50688881234");
    const url = whatsappUrl("50688881234", "hola mundo\n✨");
    expect(url.startsWith("https://wa.me/50688881234?text=")).toBe(true);
    expect(url).toContain("hola%20mundo%0A");
  });
});
