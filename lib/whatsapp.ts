import { colones } from "./format";
import type { DeliveryMethod, Order, PaymentMethod } from "./types";

export const DELIVERY_LABEL: Record<DeliveryMethod, string> = {
  gam: "Envío en el GAM (1-2 días)",
  resto: "Envío fuera del GAM (3-5 días)",
  retiro: "Retiro en punto aliado",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  sinpe: "SINPE Móvil",
  transferencia: "Transferencia bancaria",
  contraentrega: "Pago contra entrega",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
};

export function cleanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Números de 8 dígitos = Costa Rica sin código de país
  return digits.length === 8 ? `506${digits}` : digits;
}

/** Texto del pedido que recibe la dueña por WhatsApp. */
export function buildOrderMessage(order: Order, brand = "AMOLÍ"): string {
  const lines: string[] = [];
  lines.push(`✨ *Nuevo pedido ${brand}* — ${order.code}`);
  lines.push("");
  lines.push("*Productos*");
  for (const it of order.items) {
    lines.push(
      `• ${it.qty} × ${it.name} (${it.color}, talla ${it.size}) — ${colones(it.price * it.qty)}`,
    );
  }
  lines.push("");
  lines.push(`Subtotal: ${colones(order.subtotal)}`);
  lines.push(
    `Envío: ${order.shipping === 0 ? "Gratis" : colones(order.shipping)}`,
  );
  lines.push(`*Total: ${colones(order.total)}*`);
  lines.push("");
  lines.push("*Datos de entrega*");
  lines.push(`Nombre: ${order.customer.name}`);
  lines.push(`Teléfono: ${order.customer.phone}`);
  if (order.delivery !== "retiro") {
    lines.push(
      `Dirección: ${order.customer.address}, ${order.customer.canton}, ${order.customer.province}`,
    );
  }
  lines.push(`Entrega: ${DELIVERY_LABEL[order.delivery]}`);
  lines.push(`Pago: ${PAYMENT_LABEL[order.payment]}`);
  if (order.customer.notes) lines.push(`Notas: ${order.customer.notes}`);
  lines.push("");
  lines.push("¡Gracias! Quedo atenta a la confirmación 💛");
  return lines.join("\n");
}

export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${cleanPhone(phone)}?text=${encodeURIComponent(message)}`;
}

/** Mensaje de la dueña hacia la clienta (plantillas del admin). */
export function customerTemplate(order: Order, kind: "confirmar" | "pago" | "enviado" | "listo"): string {
  const first = order.customer.name.split(" ")[0];
  switch (kind) {
    case "confirmar":
      return `Hola ${first} 💛 Soy de AMOLÍ. Recibimos tu pedido ${order.code} por ${colones(order.total)}. ¿Me confirmas la dirección y el método de pago para reservarlo?`;
    case "pago":
      return `Hola ${first} 💛 Tu pedido ${order.code} por ${colones(order.total)} está reservado. Cuando realices el pago me envías el comprobante por aquí y lo despachamos.`;
    case "enviado":
      return `Hola ${first} ✨ ¡Tu pedido ${order.code} ya va en camino! Muchas gracias por confiar en AMOLÍ. Cuéntame cómo te queda 💛`;
    case "listo":
      return `Hola ${first} ✨ Tu pedido ${order.code} está listo. ¿Coordinamos la entrega?`;
  }
}
