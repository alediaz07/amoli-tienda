"use client";

import { useEffect, useRef, useState } from "react";
import { Card, PageHeader } from "@/components/admin";
import { SiteImage } from "@/components/SiteImage";
import { hashPassword, newSalt } from "@/lib/auth";
import { getSupabase, useSupabaseBackend } from "@/lib/data/supabase/client";
import { compressImage } from "@/lib/image";
import { DEFAULT_SITE_IMAGES, DEFAULT_SIZE_GUIDE } from "@/lib/seed";
import { useData } from "@/lib/state/data";
import type { Settings, SiteImages, SizeGuideRow } from "@/lib/types";
import { cleanPhone, whatsappUrl } from "@/lib/whatsapp";

export default function SettingsPage() {
  const { settings, repo } = useData();
  const [s, setS] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const [pwd, setPwd] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setS(settings), [settings]);
  const upd = <K extends keyof Settings>(k: K, v: Settings[K]) => { setS((p) => ({ ...p, [k]: v })); setSaved(false); };
  const updShip = (k: keyof Settings["shipping"], v: number) => { setS((p) => ({ ...p, shipping: { ...p.shipping, [k]: v } })); setSaved(false); };
  const guide = s.sizeGuide ?? DEFAULT_SIZE_GUIDE;
  const updGuide = (patch: Partial<Settings["sizeGuide"]>) => upd("sizeGuide", { ...guide, ...patch });
  const updGuideRow = (index: number, key: keyof SizeGuideRow, value: string) => {
    updGuide({ rows: guide.rows.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row) });
  };

  const img: SiteImages = { ...DEFAULT_SITE_IMAGES, ...s.siteImages };
  const updImg = (patch: Partial<SiteImages>) => upd("siteImages", { ...img, ...patch });
  const pickImg = async (key: "hero" | "manifesto", f: File | undefined) => {
    if (!f) return;
    setImageError(null);
    try {
      updImg({ [key]: await compressImage(f, key === "hero" ? 2200 : 1600, 0.85) });
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "No se pudo abrir la foto.");
    }
  };

  const save = async () => {
    await repo.saveSettings({ ...s, whatsappNumber: cleanPhone(s.whatsappNumber) });
    setSaved(true);
  };

  const exportData = async () => {
    const blob = new Blob([await repo.exportAll()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `amoli-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = async (f: File | undefined) => {
    if (!f) return;
    if (!confirm("Esto reemplazará productos, pedidos y ajustes actuales. ¿Continuar?")) return;
    try { await repo.importAll(await f.text()); setMsg("Datos importados correctamente."); } catch { setMsg("El archivo no es válido."); }
  };
  const changePwd = async () => {
    if (pwd.length < 6) return setMsg("La contraseña debe tener al menos 6 caracteres.");
    if (useSupabaseBackend) {
      const { error } = await getSupabase().auth.updateUser({ password: pwd });
      setPwd("");
      return setMsg(error ? "No se pudo cambiar la contraseña." : "Contraseña actualizada.");
    }
    const salt = newSalt();
    await repo.saveSettings({ ...s, adminSalt: salt, adminPasswordHash: await hashPassword(pwd, salt) });
    setPwd("");
    setMsg("Contraseña actualizada.");
  };

  return (
    <>
      <PageHeader title="Ajustes" actions={<button className="btn btn-primary btn-sm" onClick={save}>{saved ? "✓ Guardado" : "Guardar cambios"}</button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="WhatsApp y contacto">
          <div className="space-y-4">
            <F label="WhatsApp que recibe los pedidos" hint="Con código de país, ej. 50688881234. Con 8 dígitos se asume Costa Rica.">
              <input className="field" inputMode="tel" value={s.whatsappNumber} onChange={(e) => upd("whatsappNumber", e.target.value)} />
            </F>
            <a className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer" href={whatsappUrl(s.whatsappNumber, "Prueba de pedido AMOLÍ ✨")}>Probar número</a>
            <F label="Instagram (sin @)"><input className="field" value={s.instagram} onChange={(e) => upd("instagram", e.target.value)} /></F>
            <F label="Correo de contacto"><input className="field" type="email" value={s.email} onChange={(e) => upd("email", e.target.value)} /></F>
          </div>
        </Card>

        <Card title="Envíos (₡)">
          <div className="grid grid-cols-2 gap-4">
            <F label="Gran Área Metropolitana"><input className="field" type="number" min={0} value={s.shipping.gamFee} onChange={(e) => updShip("gamFee", +e.target.value)} /></F>
            <F label="Resto del país"><input className="field" type="number" min={0} value={s.shipping.restoFee} onChange={(e) => updShip("restoFee", +e.target.value)} /></F>
            <F label="Retiro en punto aliado"><input className="field" type="number" min={0} value={s.shipping.retiroFee} onChange={(e) => updShip("retiroFee", +e.target.value)} /></F>
          </div>
        </Card>

        <Card title="Datos de pago">
          <div className="space-y-4">
            <F label="Número SINPE Móvil"><input className="field" value={s.sinpeNumber} onChange={(e) => upd("sinpeNumber", e.target.value)} /></F>
            <F label="A nombre de"><input className="field" value={s.sinpeName} onChange={(e) => upd("sinpeName", e.target.value)} /></F>
            <F label="Cuenta bancaria / IBAN (opcional)"><input className="field" value={s.bankAccount} onChange={(e) => upd("bankAccount", e.target.value)} /></F>
          </div>
        </Card>

        <Card title="Banner promocional">
          <label className="mb-4 flex items-center gap-2 text-sm text-bordo"><input type="checkbox" className="h-4 w-4 accent-[var(--bordo)]" checked={s.promoBanner.enabled} onChange={(e) => upd("promoBanner", { ...s.promoBanner, enabled: e.target.checked })} /> Mostrar banner en la tienda</label>
          <F label="Texto"><input className="field" value={s.promoBanner.text} onChange={(e) => upd("promoBanner", { ...s.promoBanner, text: e.target.value })} /></F>
          <p className="mt-2 text-xs text-beige">Ideas: «Black Friday: 15 % en sets», «Día de la Madre: kits de regalo».</p>
        </Card>

        <Card title="Imágenes del sitio" className="lg:col-span-2">
          {imageError && <p className="err mb-3" role="alert">{imageError}</p>}
          <p className="mb-4 text-sm text-beige">Cambia la foto de portada y la del manifiesto cuando quieras: el diseño no se altera. Recuerda presionar «Guardar cambios».</p>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="label">Foto de portada</p>
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-bordo">
                <SiteImage src={img.hero} alt="Portada" sizes="500px" className={img.heroTint ? "opacity-80 mix-blend-luminosity" : ""} style={{ objectPosition: `${img.heroFocusX}% ${img.heroFocusY}%` }} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c0009] via-[#39000f]/30 to-transparent" />
                <span className="absolute bottom-3 left-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">Vista previa</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="btn btn-outline btn-sm relative min-h-11 cursor-pointer focus-within:ring-2 focus-within:ring-bordo">Cambiar foto<input type="file" accept="image/*" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={(e) => { void pickImg("hero", e.target.files?.[0]); e.target.value = ""; }} /></label>
                <button type="button" className="btn btn-sm border border-linea text-beige" onClick={() => updImg({ hero: DEFAULT_SITE_IMAGES.hero, heroFocusX: DEFAULT_SITE_IMAGES.heroFocusX, heroFocusY: DEFAULT_SITE_IMAGES.heroFocusY })}>Restaurar original</button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <label className="block text-xs text-beige">Encuadre horizontal ({img.heroFocusX}%)<input type="range" min={0} max={100} value={img.heroFocusX} onChange={(e) => updImg({ heroFocusX: +e.target.value })} className="mt-1 w-full accent-[var(--bordo)]" /></label>
                <label className="block text-xs text-beige">Encuadre vertical ({img.heroFocusY}%)<input type="range" min={0} max={100} value={img.heroFocusY} onChange={(e) => updImg({ heroFocusY: +e.target.value })} className="mt-1 w-full accent-[var(--bordo)]" /></label>
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-bordo"><input type="checkbox" className="h-4 w-4 accent-[var(--bordo)]" checked={img.heroTint} onChange={(e) => updImg({ heroTint: e.target.checked })} /> Tinte borgoña sobre la foto</label>
            </div>
            <div>
              <p className="label">Foto del manifiesto (sección con el patrón)</p>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-bordo"><SiteImage src={img.manifesto} alt="Manifiesto" sizes="500px" /></div>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="btn btn-outline btn-sm relative min-h-11 cursor-pointer focus-within:ring-2 focus-within:ring-bordo">Cambiar foto<input type="file" accept="image/*" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={(e) => { void pickImg("manifesto", e.target.files?.[0]); e.target.value = ""; }} /></label>
                <button type="button" className="btn btn-sm border border-linea text-beige" onClick={() => updImg({ manifesto: DEFAULT_SITE_IMAGES.manifesto })}>Restaurar original</button>
              </div>
              <p className="mt-3 text-xs text-beige">Las fotos de los productos se cambian en Productos → Editar.</p>
            </div>
          </div>
        </Card>

        <Card title="Guía de tallas" className="lg:col-span-2">
          <p className="mb-5 text-sm leading-relaxed text-beige">
            Estos datos se muestran tanto en la página Guía de tallas como en la ventana de cada producto. Puedes escribir rangos como 76–80 o una medida única.
          </p>

          <div className="grid gap-4 lg:grid-cols-2">
            <F label="Texto introductorio">
              <textarea
                className="field"
                rows={4}
                value={guide.intro}
                onChange={(e) => updGuide({ intro: e.target.value })}
              />
            </F>
            <F label="Nota final">
              <textarea
                className="field"
                rows={4}
                value={guide.note}
                onChange={(e) => updGuide({ note: e.target.value })}
              />
            </F>
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-linea">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-[0.7fr_1fr_1fr_1fr_auto] gap-2 bg-bordo px-3 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-white">
                <span>Talla</span>
                <span>Busto (cm)</span>
                <span>Cintura (cm)</span>
                <span>Cadera (cm)</span>
                <span className="sr-only">Acciones</span>
              </div>

              <div className="divide-y divide-linea">
                {guide.rows.map((row, index) => (
                  <div key={index} className="grid grid-cols-[0.7fr_1fr_1fr_1fr_auto] items-center gap-2 bg-papel px-3 py-2">
                    <input className="field min-w-0" value={row.size} aria-label={`Talla fila ${index + 1}`} onChange={(e) => updGuideRow(index, "size", e.target.value)} />
                    <input className="field min-w-0" value={row.bust} aria-label={`Busto fila ${index + 1}`} onChange={(e) => updGuideRow(index, "bust", e.target.value)} />
                    <input className="field min-w-0" value={row.waist} aria-label={`Cintura fila ${index + 1}`} onChange={(e) => updGuideRow(index, "waist", e.target.value)} />
                    <input className="field min-w-0" value={row.hip} aria-label={`Cadera fila ${index + 1}`} onChange={(e) => updGuideRow(index, "hip", e.target.value)} />
                    <button
                      type="button"
                      className="h-10 rounded-lg px-3 text-sm text-error transition hover:bg-error/5 disabled:opacity-40"
                      disabled={guide.rows.length <= 1}
                      aria-label={`Eliminar talla ${row.size || index + 1}`}
                      onClick={() => updGuide({ rows: guide.rows.filter((_, rowIndex) => rowIndex !== index) })}
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => updGuide({ rows: [...guide.rows, { size: "", bust: "", waist: "", hip: "" }] })}
            >
              Agregar talla
            </button>
            <button
              type="button"
              className="btn btn-sm border border-linea text-beige"
              onClick={() => upd("sizeGuide", DEFAULT_SIZE_GUIDE)}
            >
              Restaurar valores iniciales
            </button>
          </div>
        </Card>

        <Card title="Política de cambios" className="lg:col-span-2">
          <textarea className="field" rows={3} value={s.returnPolicy} onChange={(e) => upd("returnPolicy", e.target.value)} />
        </Card>

        <Card title="Seguridad">
          <F label="Nueva contraseña del panel"><input className="field" type="password" autoComplete="new-password" value={pwd} onChange={(e) => setPwd(e.target.value)} /></F>
          <button className="btn btn-outline btn-sm mt-3" onClick={changePwd} disabled={!pwd}>Cambiar contraseña</button>
        </Card>

        <Card title="Respaldo de datos">
          <p className="mb-3 text-sm text-beige">Mientras los datos viven en este dispositivo, descarga un respaldo con frecuencia.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-outline btn-sm" onClick={exportData}>Exportar respaldo</button>
            <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>Importar</button>
            <input ref={fileRef} type="file" accept="application/json" className="sr-only" onChange={(e) => { void importData(e.target.files?.[0]); e.target.value = ""; }} />
            <button className="btn btn-sm border border-error/40 text-error hover:bg-error/5" onClick={async () => { if (confirm("Se borrarán pedidos y productos y se restaurará el catálogo de ejemplo. ¿Continuar?")) { await repo.resetDemo(); setMsg("Catálogo de ejemplo restaurado."); } }}>Restaurar demo</button>
          </div>
        </Card>
      </div>
      {msg && <p role="status" className="mt-4 rounded-xl bg-bordo p-3 text-center text-sm text-white">{msg}</p>}
    </>
  );
}

function F({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-beige">{hint}</span>}</label>;
}
