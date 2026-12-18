"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { CartLines } from "@/components/CartDrawer";
import { IconWhatsApp } from "@/components/ui";
import { StockError } from "@/lib/data/repository";
import { colones } from "@/lib/format";
import { totalsFor } from "@/lib/pricing";
import { PROVINCES } from "@/lib/seed";
import { useCart } from "@/lib/state/cart";
import { useData } from "@/lib/state/data";
import type { DeliveryMethod, PaymentMethod } from "@/lib/types";
import { buildOrderMessage, whatsappUrl } from "@/lib/whatsapp";

const FORM_KEY = "amoli-checkout-v1";

const schema = z
  .object({
    name: z.string().trim().min(3, "Escribe tu nombre completo"),
    phone: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").replace(/^506/, "").length === 8, "Ingresa un teléfono de 8 dígitos"),
    province: z.string(),
    canton: z.string().trim(),
    address: z.string().trim(),
    notes: z.string().trim().optional(),
    delivery: z.enum(["gam", "resto", "retiro"]),
    payment: z.enum(["sinpe", "transferencia", "contraentrega"]),
  })
  .superRefine((v, ctx) => {
    if (v.delivery !== "retiro") {
      if (v.canton.length < 2) ctx.addIssue({ code: "custom", path: ["canton"], message: "Indica tu cantón o distrito" });
      if (v.address.length < 8) ctx.addIssue({ code: "custom", path: ["address"], message: "Agrega señas de tu dirección" });
    }
  });

type FormState = z.input<typeof schema>;
const EMPTY: FormState = {
  name: "",
  phone: "",
  province: "San José",
  canton: "",
  address: "",
  notes: "",
  delivery: "gam",
  payment: "sinpe",
};

export default function CartPage() {
  const { lines, clear } = useCart();
  const { settings, repo } = useData();
  const router = useRouter();
  const [f, setF] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FORM_KEY);
      if (raw) setF({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(FORM_KEY, JSON.stringify(f));
    } catch {}
  }, [f]);

  const cfg = settings.shipping;
  const totals = useMemo(() => totalsFor(lines, f.delivery as DeliveryMethod, cfg), [lines, f.delivery, cfg]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k as string]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!privacyAccepted) {
      setServerError("Debes aceptar la Política de privacidad para enviar el pedido.");
      return;
    }
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      setServerError("Revisa los campos marcados en rojo para continuar.");
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      }, 60);
      return;
    }
    const d = parsed.data;
    setBusy(true);
    // Abrimos la pestaña de WhatsApp de inmediato (evita el bloqueo de pop-ups) y la dirigimos al terminar.
    const popup = window.open("", "_blank");
    try {
      const order = await repo.createOrder({
        customer: {
          name: d.name,
          phone: d.phone,
          province: d.province,
          canton: d.canton,
          address: d.address,
          notes: d.notes || undefined,
        },
        delivery: d.delivery,
        payment: d.payment,
        shipping: totals.shipping,
        items: lines.map(({ stock: _s, preorder: _p, slug: _sl, ...item }) => {
          void _s; void _p; void _sl;
          return item;
        }),
      });
      void repo.track("checkout_whatsapp");
      const url = whatsappUrl(settings.whatsappNumber, buildOrderMessage(order, settings.brandName));
      if (popup) popup.location.href = url;
      clear();
      router.push(`/gracias?code=${order.code}`);
    } catch (err) {
      popup?.close();
      setServerError(err instanceof StockError ? err.message : "No pudimos crear tu pedido. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-6 py-32 text-center">
        <p className="font-display text-5xl text-bordo">Tu carrito está vacío</p>
        <p className="mt-4 text-beige">Agrega tus piezas favoritas y vuelve aquí para finalizar.</p>
        <Link href="/tienda" className="btn btn-primary mt-8">Ir a la tienda</Link>
      </div>
    );
  }

  const isPickup = f.delivery === "retiro";

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-8 md:pt-14">
      <h1 className="font-display text-center text-4xl text-bordo md:text-6xl">Finalizar pedido</h1>
      <p className="mx-auto mt-3 max-w-md text-center text-sm text-beige">Completa tus datos y te abrimos WhatsApp con tu pedido listo. Nosotras confirmamos contigo el pago y la entrega.</p>

      <div className="mt-10 grid gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
        <div className="min-w-0 space-y-8 md:space-y-10">
          <section>
            <StepTitle n={1} title="Tu carrito" />
            <div className="mt-4 rounded-2xl bg-papel px-3 md:px-5">
              <CartLines />
            </div>
          </section>

          <section>
            <StepTitle n={2} title="Tus datos" />
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field label="Nombre completo" error={errors.name} className="md:col-span-2">
                <input className="field" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />
              </Field>
              <Field label="Teléfono / WhatsApp" error={errors.phone}>
                <input className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="8888-8888" value={f.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
              </Field>
            </div>
          </section>

          <section>
            <StepTitle n={3} title="Entrega" />
            <div className="mt-4 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Método de entrega">
              {(
                [
                  ["gam", "Gran Área Metropolitana", "1–2 días hábiles"],
                  ["resto", "Resto del país", "3–5 días hábiles"],
                  ["retiro", "Retiro en punto aliado", "Coordinamos contigo"],
                ] as [DeliveryMethod, string, string][]
              ).map(([id, t, s]) => (
                <Radio key={id} checked={f.delivery === id} onChange={() => set("delivery", id)} title={t} sub={s} price={id === "retiro" && cfg.retiroFee === 0 ? undefined : colones(totalsFor(lines, id, cfg).shipping)} />
              ))}
            </div>
            {!isPickup && (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Field label="Provincia">
                  <select className="field" value={f.province} onChange={(e) => set("province", e.target.value)}>
                    {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </Field>
                <Field label="Cantón / Distrito" error={errors.canton}>
                  <input className="field" value={f.canton} onChange={(e) => set("canton", e.target.value)} aria-invalid={!!errors.canton} />
                </Field>
                <Field label="Dirección exacta" error={errors.address} className="md:col-span-2">
                  <textarea className="field" rows={2} placeholder="Señas: calle, casa, color, referencias…" value={f.address} onChange={(e) => set("address", e.target.value)} aria-invalid={!!errors.address} />
                </Field>
              </div>
            )}
            <Field label="Notas (opcional)" className="mt-4">
              <input className="field" placeholder="Ej.: horario de entrega, regalo…" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </section>

          <section>
            <StepTitle n={4} title="Pago" />
            <p className="mt-2 text-sm text-beige">No pagas aquí. Confirmamos por WhatsApp y te damos los datos de pago.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Método de pago">
              {(
                [
                  ["sinpe", "SINPE Móvil", "El más rápido"],
                  ["transferencia", "Transferencia", "Bancaria"],
                  ["contraentrega", "Contra entrega", "Solo en el GAM"],
                ] as [Extract<PaymentMethod, "sinpe" | "transferencia" | "contraentrega">, string, string][]
              ).map(([id, t, s]) => (
                <Radio key={id} checked={f.payment === id} onChange={() => set("payment", id)} title={t} sub={s} />
              ))}
            </div>
          </section>
        </div>

        {/* Resumen */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-linea bg-papel p-4 sm:p-6">
            <h2 className="font-display text-3xl text-bordo">Resumen</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-beige">Subtotal</dt><dd>{colones(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-beige">Envío</dt><dd>{colones(totals.shipping)}</dd></div>
              <div className="hairline-metal" />
              <div className="flex items-baseline justify-between text-lg"><dt className="font-semibold text-bordo">Total</dt><dd className="font-semibold text-bordo">{colones(totals.total)}</dd></div>
            </dl>
            {serverError && <p role="alert" className="mt-4 rounded-xl bg-error/10 p-3 text-sm text-error">{serverError}</p>}
            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-linea bg-crema/45 p-3 text-[0.75rem] leading-relaxed text-beige">
              <input
                type="checkbox"
                checked={privacyAccepted}
                onChange={(e) => {
                  setPrivacyAccepted(e.target.checked);
                  if (e.target.checked && serverError?.includes("Política de privacidad")) setServerError(null);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#39000f]"
                required
              />
              <span>
                He leído y acepto la{" "}
                <Link href="/privacidad" target="_blank" className="font-medium text-bordo underline underline-offset-2">
                  Política de privacidad
                </Link>
                {" "}y autorizo el tratamiento de mis datos para gestionar este pedido.
              </span>
            </label>
            <button type="submit" disabled={busy} className="btn btn-wa mt-5 w-full !min-h-14 !px-3">
              <IconWhatsApp width={22} height={22} /> {busy ? "Preparando…" : "Enviar pedido por WhatsApp"}
            </button>
            <p className="mt-3 text-center text-[0.75rem] leading-relaxed text-beige">Se abrirá WhatsApp con tu pedido. Reservamos tus prendas mientras confirmamos contigo.</p>
            <p className="mt-4 border-t border-linea pt-4 text-[0.75rem] leading-relaxed text-beige">
              <strong className="text-bordo">Cambios:</strong> primer cambio de talla gratis en 7 días. <Link href="/envios-y-cambios" className="underline underline-offset-2">Ver política</Link>
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3">
      <span className="bg-metal flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-bordo">{n}</span>
      <span className="text-[0.85rem] font-semibold uppercase tracking-[0.16em] text-bordo">{title}</span>
    </h2>
  );
}

function Field({ label, error, children, className = "" }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="err block" role="alert" data-err>{error}</span>}
    </label>
  );
}

function Radio({ checked, onChange, title, sub, price }: { checked: boolean; onChange: () => void; title: string; sub: string; price?: string }) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onChange} className={`rounded-2xl border p-4 text-left transition ${checked ? "border-bordo bg-bordo/[0.04] ring-1 ring-bordo" : "border-linea bg-papel hover:border-bordo/50"}`}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-bordo">{title}</span>
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${checked ? "border-bordo" : "border-linea"}`}>
          {checked && <span className="h-2.5 w-2.5 rounded-full bg-bordo" />}
        </span>
      </span>
      <span className="mt-1 block text-[0.78rem] text-beige">{sub}</span>
      {price && <span className="mt-2 block text-[0.8rem] font-medium text-bordo">{price}</span>}
    </button>
  );
}
