"use client";

import { useRef, useState } from "react";
import { Empty, PageHeader } from "@/components/admin";
import { SetConfigurator } from "@/components/SetConfigurator";
import { catalogPrice } from "@/lib/sets";
import { ProductImage } from "@/components/ProductImage";
import { PRODUCT_PHOTO_ACCEPT } from "@/lib/product-photo-file";
import { productPhotoSources } from "@/lib/product-photo-sources";
import { PhotoMoireEditor } from "@/components/admin/PhotoMoireEditor";
import { IconClose, IconEdit, IconPlus, IconTrash } from "@/components/ui";
import { totalStock } from "@/lib/data/stock";
import { colones, slugify, uid } from "@/lib/format";
import { compressImage } from "@/lib/image";
import { prepareProductPhoto, productPhotoQualityEnabled, productPhotoStorageEnabled, uploadProductPhoto, type PreparedPhoto } from "@/lib/product-photo-upload";
import { useData } from "@/lib/state/data";
import { ALL_SIZES, CATEGORIES, type Category, type Product, type SetConfig, type Size, type Variant } from "@/lib/types";

export default function Products() {
  const { products, repo } = useData();
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  return (
    <>
      <PageHeader title="Productos" subtitle={`${products.length} productos`} actions={<button className="btn btn-primary btn-sm" onClick={() => setEditing("new")}><IconPlus width={16} height={16} /> Nuevo</button>} />
      {products.length === 0 ? <Empty>Aún no hay productos.</Empty> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {products.map((p) => (
            <li key={p.id} className="flex gap-4 rounded-2xl border border-linea bg-papel p-3">
              <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-arena"><ProductImage src={p.images[0]} alt={p.name} sizes="100px" /></div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-bordo">{p.name}</p>
                    <p className="text-xs text-beige">{CATEGORIES.find((c) => c.id === p.category)?.singular} · {p.setConfig ? "Desde " + colones(catalogPrice(p, products)) : colones(p.price)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase ${p.active ? "bg-ok/12 text-ok" : "bg-arena text-beige"}`}>{p.active ? "Visible" : "Oculto"}</span>
                </div>
                <p className="mt-1 text-xs text-beige">{p.setConfig ? "Inventario de las prendas vinculadas" : totalStock(p) + " uds · " + p.variants.length + " variantes"}</p>
                <div className="mt-auto flex gap-2 pt-2">
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing(p)}><IconEdit width={14} height={14} /> Editar</button>
                  <button className="btn btn-sm border border-linea text-beige hover:text-error" onClick={() => repo.saveProduct({ ...p, active: !p.active })}>{p.active ? "Ocultar" : "Publicar"}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Editor
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (p) => { await repo.saveProduct(p); setEditing(null); }}
          onDelete={editing !== "new" ? async () => { if (products.some(p => p.setConfig && [...(p.setConfig.topIds ?? p.setConfig.upperIds ?? []), ...(p.setConfig.shortIds ?? p.setConfig.lowerIds ?? []), ...(p.setConfig.leggingIds ?? p.setConfig.lowerIds ?? [])].includes(editing.id))) { alert("Desvincula primero esta prenda de los conjuntos."); return; } if (confirm("¿Eliminar este producto definitivamente?")) { await repo.deleteProduct(editing.id); setEditing(null); } } : undefined}
        />
      )}
    </>
  );
}

interface ColorDef { name: string; hex: string }

function Editor({ initial, onClose, onSave, onDelete }: { initial: Product | null; onClose: () => void; onSave: (p: Product) => Promise<void>; onDelete?: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState<Category>(initial?.category ?? "leggings");
  const { products } = useData();
  const [linked, setLinked] = useState(!!initial?.setConfig);
  const legacyLowerIds = initial?.setConfig?.lowerIds ?? [];
  const [config, setConfig] = useState<SetConfig>(() => ({
    topIds: initial?.setConfig?.topIds ?? initial?.setConfig?.upperIds ?? [],
    shortIds: initial?.setConfig?.shortIds ?? legacyLowerIds.filter((id) => products.find((product) => product.id === id)?.category === "shorts"),
    leggingIds: initial?.setConfig?.leggingIds ?? legacyLowerIds.filter((id) => products.find((product) => product.id === id)?.category === "leggings"),
    allowSeparate: initial?.setConfig?.allowSeparate ?? true,
    specialPrice: initial?.setConfig?.specialPrice,
  }));
  const [preview, setPreview] = useState(false);
  const hasLegacyStock = !!(products.find(p => p.id === initial?.id) ?? initial)?.variants.some(v => v.stock > 0 || v.preorder);
  const linkedSet = category === "sets" && linked;
  const candidates = (piece: "top" | "short" | "leggings") => products.filter((product) =>
    product.id !== initial?.id && !product.setConfig &&
    product.category === (piece === "top" ? "tops" : piece === "short" ? "shorts" : "leggings"),
  );

  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [fabric, setFabric] = useState(initial?.fabric ?? "90 % nylon · 10 % spandex, suave, compresiva y opaca.");
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [compareAt, setCompareAt] = useState(initial?.compareAt ?? 0);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [isNew, setIsNew] = useState(initial?.isNew ?? false);
  const [active, setActive] = useState(initial?.active ?? true);
  const [threshold, setThreshold] = useState(initial?.lowStockThreshold ?? 3);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const draftSet = { ...initial, id: initial?.id ?? "preview", name, active:true, setConfig:config, price, images, variants:[] } as Product;
  const [pending, setPending] = useState<Map<string, PreparedPhoto>>(() => new Map());
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const storageEnabled = productPhotoStorageEnabled;
  const qualityEnabled = productPhotoQualityEnabled;
  const replacements = useRef(new Map<string, string>());
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [moireIndex,setMoireIndex]=useState<number|null>(null);
  const [moirePhoto,setMoirePhoto]=useState<PreparedPhoto|null>(null);
  const [moireExisting,setMoireExisting]=useState(false);
  const close = () => { if (!busyRef.current && moireIndex===null) onClose(); };
  const [rail] = useState<Product["rail"]>(initial?.rail);
  const [model, setModel] = useState<NonNullable<Product["model"]>>(initial?.model ?? {});
  const [colors, setColors] = useState<ColorDef[]>(
    initial ? Array.from(new Map(initial.variants.map((v) => [v.color, v.colorHex])).entries()).map(([name, hex]) => ({ name, hex })) : [{ name: "Negro", hex: "#141012" }],
  );
  const [sizes, setSizes] = useState<Size[]>(initial ? ALL_SIZES.filter((s) => initial.variants.some((v) => v.size === s)) : ["XS", "S", "M", "L", "XL"]);
  const [stock, setStock] = useState<Record<string, number>>(Object.fromEntries((initial?.variants ?? []).map((v) => [`${v.color}|${v.size}`, v.stock])));
  const [pre, setPre] = useState<Record<string, boolean>>(Object.fromEntries((initial?.variants ?? []).map((v) => [`${v.color}|${v.size}`, !!v.preorder])));
  const [err, setErr] = useState<string | null>(null);
  // Para no re-crear combinaciones color+talla que se quitaron a mano en Inventario.
  const initialSizes = new Set(initial?.variants.map((v) => v.size) ?? []);
  const initialColors = new Set(initial?.variants.map((v) => v.color) ?? []);

  const addFiles = async (files: FileList | null, replaceIndex?: number) => {
    if (!files?.length || busyRef.current || moireIndex !== null) return;
    const selected = Array.from(files);
    const out: string[] = [];
    const preparedPhotos: PreparedPhoto[] = [];
    const errors: string[] = [];
    busyRef.current = true;
    setBusy(true);
    setPhotoError(null);
    setPhotoInfo(null);
    try {
      for (const [index, file] of selected.entries()) {
        setProgress(`Preparando foto ${index + 1} de ${selected.length}…`);
        try {
          if (qualityEnabled) {
            const prepared = await prepareProductPhoto(file);
            preparedPhotos.push(prepared);
            out.push(prepared.preview);
          } else {
            out.push(await compressImage(file));
          }
        } catch (error) {
          errors.push(`${file.name}: ${error instanceof Error ? error.message : "No se pudo preparar la foto."}`);
        }
      }
      if (preparedPhotos.length) {
        setPending((current) => new Map([...current, ...preparedPhotos.map((photo) => [photo.preview, photo] as const)]));
      }
      if (replaceIndex !== undefined && out.length === 1) {
        const old = images[replaceIndex];
        for (const [from, to] of replacements.current) if (to === old) replacements.current.set(from, out[0]);
        replacements.current.set(old, out[0]);
        setImages((prev) => prev.map((src, i) => i === replaceIndex ? out[0] : src));
      } else if (out.length) {
        setImages((prev) => [...prev, ...out]);
      }
      if (out.length) setPhotoInfo(`${out.length} ${out.length === 1 ? "foto lista" : "fotos listas"}. Pulsa Guardar para ${storageEnabled ? "subirlas" : "guardarlas"}.`);
      if (errors.length) setPhotoError(errors.join("\n"));
    } finally {
      busyRef.current = false;
      setBusy(false);
      setProgress(null);
    }
  };

  const openMoire = async (index:number) => {
    if(busyRef.current || moireIndex!==null || !qualityEnabled)return;
    const src=images[index];
    if(!src || src.startsWith("ph:"))return;
    const selected=pending.get(src);
    setErr(null);
    if(selected){
      setMoirePhoto(selected);setMoireExisting(false);setMoireIndex(index);return;
    }
    busyRef.current=true;setBusy(true);
    try{
      // Existing images can be processed without re-uploading their original.
      // The existing catalogue reference is not changed until Apply and Save.
      const response=await fetch(productPhotoSources(src)?.original ?? src,{credentials:"omit"});
      if(!response.ok)throw Error("No se pudo abrir la fotografía.");
      const blob=await response.blob();
      if(!blob.type.startsWith("image/"))throw Error("El archivo no es una imagen compatible.");
      const source=new File([blob],"foto-publicada",{type:blob.type});
      const prepared=await prepareProductPhoto(source);
      setMoirePhoto(prepared);setMoireExisting(true);setMoireIndex(index);
    }catch(error){
      setErr((error instanceof Error?error.message:"No se pudo cargar la foto.")+" Utiliza Reemplazar para seleccionar el archivo original.");
    }finally{busyRef.current=false;setBusy(false);}
  };
  const closeMoire=()=>{setMoireIndex(null);setMoirePhoto(null);setMoireExisting(false);};

  const save = async () => {
    if (busyRef.current || moireIndex!==null) return;
    if (!name.trim()) return setErr("El nombre es obligatorio.");
    if (linkedSet) {
      if (hasLegacyStock && !initial?.setConfig) return setErr("Primero concilia las existencias del set original en Inventario. No se duplicarán automáticamente.");
      if (!config.topIds.length || !config.shortIds.length || !config.leggingIds.length ||
        !config.topIds.every((id) => candidates("top").some((product) => product.id === id && product.active)) ||
        !config.shortIds.every((id) => candidates("short").some((product) => product.id === id && product.active)) ||
        !config.leggingIds.every((id) => candidates("leggings").some((product) => product.id === id && product.active))) {
        return setErr("Selecciona al menos un top, un short y un leggings visibles.");
      }
      if (config.specialPrice !== undefined && (!Number.isFinite(config.specialPrice) || config.specialPrice <= 0)) return setErr("Indica un precio especial válido o déjalo vacío.");
    }
    if (!linkedSet && price <= 0) return setErr("Indica el precio.");
    if (!linkedSet && (colors.length === 0 || colors.some((c) => !c.name.trim()))) return setErr("Agrega al menos un color con nombre.");
    if (!linkedSet && sizes.length === 0) return setErr("Selecciona al menos una talla.");
    const existing = new Map((initial?.variants ?? []).map((v) => [`${v.color}|${v.size}`, v]));
    const code = slugify(name).slice(0, 6).toUpperCase() || "PRD";
    const variants: Variant[] = colors.flatMap((c) =>
      sizes.flatMap((s) => {
        const key = `${c.name}|${s}`;
        const prev = existing.get(key);
        if (initial && !prev && initialSizes.has(s) && initialColors.has(c.name)) return []; // quitada a mano
        return [{
          id: prev?.id ?? uid("v"),
          size: s,
          color: c.name.trim(),
          colorHex: c.hex,
          sku: prev?.sku ?? `AM-${code}-${c.name.slice(0, 3).toUpperCase()}-${s}`,
          stock: Math.max(0, Math.floor(stock[key] ?? 0)),
          preorder: !!pre[key],
        }];
      }),
    );
    busyRef.current = true;
    setBusy(true);
    setErr(null);
    try {
      const savedImages: string[] = [];
      const totalPending = images.filter((src) => pending.has(src)).length;
      let current = 0;
      for (const src of images) {
        const prepared = pending.get(src);
        if (!prepared) {
          savedImages.push(src);
          continue;
        }
        current += 1;
        const label = `Subiendo foto ${current} de ${totalPending}`;
        setProgress(label + "…");
        try {
          savedImages.push(await uploadProductPhoto(prepared, (percent) => setProgress(`${label} · ${percent}%`)));
        } catch (error) {
          const detail = error instanceof Error ? error.message : "Revisa tu conexión.";
          throw new Error(`${prepared.source.name}: ${detail} Pulsa Guardar para reintentar.`, { cause: error });
        }
      }
      setProgress("Guardando producto…");
      const resolved = new Map(images.map((src, i) => [src, savedImages[i]]));
      // Preserve color galleries; update references only for photos explicitly replaced.
      const colorImages = initial?.colorImages && Object.fromEntries(Object.entries(initial.colorImages).map(([color, gallery]) => [
        color, gallery.map(src => resolved.get(replacements.current.get(src) ?? src) ?? src),
      ]));
      const createdAt = initial?.createdAt ?? Date.now();
      await onSave({
      id: initial?.id ?? uid("p"),
      slug: initial?.slug ?? slugify(name),
      name: name.trim(),
      category,
      tagline: tagline.trim(),
      description: description.trim(),
      details: initial?.details ?? ["Logo de estrella en PVC silicona oro rosa", "Hecha para tu vida real"],
      fabric,
      price: linkedSet ? catalogPrice(draftSet, products) : price,
      compareAt: !linkedSet && compareAt > price ? compareAt : undefined,
      setConfig: linkedSet ? config : undefined,
      images: savedImages.length ? savedImages : ["ph:#4A0F22"],
      colorImages,
      rail,
      model: model.front || model.back ? model : undefined,
      featured,
      isNew,
      active,
      lowStockThreshold: threshold,
      variants: linkedSet ? (products.find(p => p.id === initial?.id) ?? initial)?.variants ?? [] : variants,
      createdAt,
      });
    } catch (error) {
      setErr(error instanceof Error ? error.message : "No se pudo guardar el producto. Intenta nuevamente.");
    } finally {
      busyRef.current = false;
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Editor de producto">
      <div className="fade absolute inset-0 bg-tinta/50" onClick={close} />
      <div className="slide-in relative flex h-dvh min-w-0 w-full max-w-2xl flex-col bg-crema shadow-2xl">
        <div className="flex items-center justify-between border-b border-linea px-5 py-4">
          <h2 className="font-display text-3xl text-bordo">{initial ? "Editar producto" : "Nuevo producto"}</h2>
          <button disabled={busy || moireIndex!==null} onClick={close} aria-label="Cerrar" className="-mr-2 p-2 text-bordo"><IconClose /></button>
        </div>
        <fieldset disabled={busy} className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <L label="Nombre"><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></L>
            <L label="Categoría">
              <select className="field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.singular}</option>)}
              </select>
            </L>
            <L label="Frase corta" className="md:col-span-2"><input className="field" value={tagline} onChange={(e) => setTagline(e.target.value)} /></L>
            <L label="Descripción" className="md:col-span-2"><textarea className="field" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></L>
            <L label="Tela"><input className="field" value={fabric} onChange={(e) => setFabric(e.target.value)} /></L>
            <L label="Alerta de stock bajo (≤)"><input className="field" type="number" min={0} value={threshold} onChange={(e) => setThreshold(+e.target.value)} /></L>
            {!linkedSet && <><L label="Precio (₡)"><input className="field" type="number" min={0} step="any" value={price || ""} onChange={(e) => setPrice(+e.target.value)} /></L>
            <L label="Precio anterior (₡, opcional)"><input className="field" type="number" min={0} step="any" value={compareAt || ""} onChange={(e) => setCompareAt(+e.target.value)} /></L></>}
          </div>

          {category === "sets" && <section className="space-y-4 rounded-xl border border-linea bg-papel p-4">
            <h3 className="font-semibold text-bordo">Prendas del conjunto</h3>
            <L label="Modalidad de venta"><select className="field" value={linked ? config.allowSeparate ? "both" : "full" : "legacy"} onChange={e => {setLinked(e.target.value !== "legacy");setConfig(c=>({...c,allowSeparate:e.target.value==="both"}));}}>
              <option value="legacy">Set completo con una sola talla</option>
              <option value="full">Set completo con tallas independientes</option>
              <option value="both">Por piezas o set completo</option>
            </select></L>
            {linked && <>
              {hasLegacyStock && <p className="err">Este conjunto tiene existencias o pre-órdenes propias. Registra sus piezas individuales y concilia el stock original antes de activar esta modalidad.</p>}
              {([
                ["top", "topIds", "Tipos de top"],
                ["short", "shortIds", "Tipos de short"],
                ["leggings", "leggingIds", "Tipos de leggings"],
              ] as const).map(([piece, key, label]) => (
                <div key={piece}>
                  <p className="label">{label}</p>
                  {candidates(piece).map((candidate) => <label key={candidate.id} className="flex items-center gap-2 py-2 text-sm text-bordo">
                    <input type="checkbox" checked={config[key].includes(candidate.id)} disabled={!candidate.active && !config[key].includes(candidate.id)}
                      onChange={(event) => setConfig((current) => ({ ...current, [key]: event.target.checked ? [...current[key], candidate.id] : current[key].filter((id) => id !== candidate.id) }))} />
                    <span>{candidate.name} · {colones(candidate.price)}{!candidate.active && " (oculto)"}</span>
                  </label>)}
                  {!candidates(piece).length && <p className="text-sm text-beige">Crea primero esta prenda en Productos, con sus fotos, colores, tallas, precio y stock.</p>}
                  {config[key].filter((id) => !candidates(piece).some((candidate) => candidate.id === id)).map((id) =>
                    <button type="button" className="text-error text-sm underline" key={id} onClick={() => setConfig((current) => ({ ...current, [key]: current[key].filter((value) => value !== id) }))}>Quitar referencia no disponible</button>,
                  )}
                </div>
              ))}
              <L label="Precio especial del conjunto de tres piezas (₡, opcional)"><input type="number" min={1} className="field" value={config.specialPrice ?? ""} onChange={e=>setConfig(c=>({...c,specialPrice:e.target.value?Number(e.target.value):undefined}))}/></L>
              <p className="text-xs text-beige">Vacío: suma del top, el short y el leggings. Cada pieza mantiene sus propios colores, tallas, existencias y precio individual.</p>
              <button type="button" className="btn btn-outline" onClick={()=>setPreview(v=>!v)}>{preview?"Cerrar vista previa":"Vista previa"}</button>
              {preview && <SetConfigurator product={draftSet} products={products} preview/>}
            </>}
          </section>}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-bordo">
            <Check label="Visible en la tienda" v={active} set={setActive} />
            <Check label="Destacado en inicio" v={featured} set={setFeatured} />
            <Check label="Etiqueta «Nuevo»" v={isNew} set={setIsNew} />
          </div>

          <div>
            <p className="label">Fotos (la primera es la principal)</p>
            {qualityEnabled && <p className="mb-2 text-xs text-beige">JPEG, PNG y WebP se muestran en la galería y en Zoom con su calidad original. Límite: 35 MB por archivo. El antimoiré se aplica solo si eliges usarlo.</p>}
            {qualityEnabled && <p className="mb-2 text-xs text-beige">Pulsa Antimoiré bajo cualquier foto para abrir el control. Puedes corregir la foto publicada o usar Reemplazar para trabajar con el original de mayor calidad.</p>}
            {photoInfo && <p className="mb-2 text-xs text-beige" role="status">{photoInfo}</p>}
            {photoError && <p className="err mb-2 whitespace-pre-line break-words" role="alert">{photoError}</p>}
            <label className="btn btn-outline relative mb-3 min-h-11 w-full cursor-pointer focus-within:ring-2 focus-within:ring-bordo sm:w-auto">
              <IconPlus /> Agregar fotos
              <input type="file" aria-label="Agregar fotos" accept={PRODUCT_PHOTO_ACCEPT} multiple disabled={busy || moireIndex !== null} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={(event) => { void addFiles(event.currentTarget.files); event.currentTarget.value = ""; }} />
            </label>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,7rem),1fr))] gap-3">
              {images.map((src, i) => {
                const photo = pending.get(src);
                return <div key={i} className="min-w-0">
                <div className="group relative h-28 w-full overflow-hidden rounded-xl bg-arena">
                  <ProductImage src={src} alt="" sizes="100px" />
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-tinta/60 p-1 text-white">
                    <button type="button" aria-label="Mover a la izquierda" disabled={busy || moireIndex!==null || i === 0} onClick={() => setImages((a) => { const b = [...a]; [b[i - 1], b[i]] = [b[i], b[i - 1]]; return b; })} className="px-1.5 disabled:opacity-30">‹</button>
                    <button type="button" aria-label="Quitar foto" disabled={busy || moireIndex!==null} onClick={() => setImages((a) => a.filter((_, k) => k !== i))} className="px-1.5"><IconTrash width={14} height={14} /></button>
                    <button type="button" aria-label="Mover a la derecha" disabled={busy || moireIndex!==null || i === images.length - 1} onClick={() => setImages((a) => { const b = [...a]; [b[i + 1], b[i]] = [b[i], b[i + 1]]; return b; })} className="px-1.5 disabled:opacity-30">›</button>
                  </div>
                </div>
                {qualityEnabled && <label className="relative mt-1 flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-linea text-xs font-semibold text-bordo focus-within:ring-2 focus-within:ring-bordo">Reemplazar<input aria-label={`Reemplazar foto ${i + 1}`} type="file" accept={PRODUCT_PHOTO_ACCEPT} disabled={busy || moireIndex!==null} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={event => { void addFiles(event.target.files, i); event.target.value = ""; }} /></label>}
                {qualityEnabled && !src.startsWith("ph:") && <button type="button" className="btn btn-outline btn-sm mt-1 w-full !px-1" disabled={busy||moireIndex!==null} onClick={()=>void openMoire(i)}>Antimoiré</button>}
                {photo && <p className="mt-1 text-[0.6rem] leading-tight text-beige" title={`Original: ${photo.originalWidth} × ${photo.originalHeight}, ${Math.round(photo.originalBytes / 1000)} KB`}>{photo.fullWidth} × {photo.fullHeight} · {Math.round(photo.full.size / 1000)} KB · {photo.full.type === "image/jpeg" ? "JPEG" : photo.full.type === "image/png" ? "PNG" : "WebP"} · {photo.preserved ? "Resolución completa" : `Q${Math.round(photo.quality * 100)}`}</p>}
                </div>
              })}
            </div>
            {moireIndex!==null && moirePhoto && <PhotoMoireEditor photo={moirePhoto} existing={moireExisting} onClose={closeMoire} onApply={prepared=>{
              const old=images[moireIndex];
              setPending((current) => new Map(current).set(prepared.preview, prepared));
              for(const [from,to] of replacements.current)if(to===old)replacements.current.set(from,prepared.preview);
              replacements.current.set(old,prepared.preview);
              setImages(prev=>prev.map((src,i)=>i===moireIndex?prepared.preview:src));
              closeMoire();setPhotoInfo("Corrección aplicada. Guarda el producto para publicar.");
            }}/>}
          </div>

          <div>
            <p className="label">Foto de modelo para la portada de colección</p>
            <p className="mb-3 text-xs text-beige">Ideal: modelo de cuerpo completo recortada, PNG o WebP con fondo transparente. Si no subes nada, se usa la primera foto del producto dentro de un marco.</p>
            <div className="flex flex-wrap gap-4">
              {(["front", "back"] as const).map((k) => (
                <div key={k} className="w-32">
                  <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-xl border border-dashed border-bordo/30 bg-[#f4efea]">
                    {model[k] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={model[k]} alt="" className="h-full w-full object-contain mix-blend-multiply" />
                    ) : (
                      <span className="px-2 text-center text-xs text-beige">{k === "front" ? "Frente" : "Espalda"}</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <label className="btn btn-outline btn-sm cursor-pointer !min-h-8 !px-3">
                      {model[k] ? "Cambiar" : "Subir"}
                      <input type="file" accept={PRODUCT_PHOTO_ACCEPT} className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { const url = await compressImage(f, 900, 0.9, true); setModel((r) => ({ ...r, [k]: url })); setErr(null); } catch (error) { setErr(error instanceof Error ? error.message : "No se pudo abrir la foto del modelo."); } }} />
                    </label>
                    {model[k] && <button type="button" aria-label="Quitar" onClick={() => setModel((r) => ({ ...r, [k]: undefined }))} className="p-1.5 text-beige hover:text-error"><IconTrash width={16} height={16} /></button>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {!linkedSet && <>
          <div>
            <p className="label">Tallas disponibles</p>
            <div className="flex flex-wrap gap-2">
              {ALL_SIZES.map((s) => (
                <button key={s} type="button" aria-pressed={sizes.includes(s)} onClick={() => setSizes((a) => a.includes(s) ? a.filter((x) => x !== s) : ALL_SIZES.filter((z) => z === s || a.includes(z)))} className={`h-10 min-w-12 rounded-full border px-3 text-sm font-semibold ${sizes.includes(s) ? "border-bordo bg-bordo text-white" : "border-linea bg-papel text-bordo"}`}>{s}</button>
              ))}
            </div>
            <p className="mt-2 text-xs text-beige">Tip: 2XL y 3XL se pueden ofrecer en «pre-orden» para reducir riesgo de inventario.</p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="label !mb-0">Colores y stock</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setColors((c) => [...c, { name: "", hex: "#a48472" }])}><IconPlus width={14} height={14} /> Color</button>
            </div>
            <div className="mt-3 space-y-4">
              {colors.map((c, ci) => (
                <div key={ci} className="rounded-xl border border-linea bg-papel p-3">
                  <div className="flex items-center gap-2">
                    <input type="color" aria-label="Color" value={c.hex} onChange={(e) => setColors((a) => a.map((x, k) => k === ci ? { ...x, hex: e.target.value } : x))} className="h-11 w-11 shrink-0 cursor-pointer rounded-full border border-linea bg-transparent p-0.5" />
                    <input className="field" placeholder="Nombre del color" value={c.name} disabled={!!initial?.variants.some((v) => v.color === c.name)} onChange={(e) => setColors((a) => a.map((x, k) => k === ci ? { ...x, name: e.target.value } : x))} />
                    <button type="button" aria-label="Quitar color" onClick={() => setColors((a) => a.filter((_, k) => k !== ci))} className="p-2 text-beige hover:text-error"><IconTrash width={18} height={18} /></button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {sizes.map((s) => {
                      const key = `${c.name}|${s}`;
                      return (
                        <div key={s} className="rounded-lg bg-crema p-2 text-center">
                          <p className="text-xs font-semibold text-bordo">{s}</p>
                          <input aria-label={`Stock ${c.name} ${s}`} type="number" min={0} className="field !min-h-9 !px-2 !py-1 text-center" value={stock[key] ?? 0} onChange={(e) => setStock((m) => ({ ...m, [key]: +e.target.value }))} />
                          <label className="mt-1 flex items-center justify-center gap-1 text-[0.65rem] text-beige"><input type="checkbox" checked={!!pre[key]} onChange={(e) => setPre((m) => ({ ...m, [key]: e.target.checked }))} /> Pre-orden</label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          </>}
        </fieldset>
        {err && <p className="err max-h-[25dvh] shrink-0 overflow-auto break-words px-4 pt-2" role="alert">{err}</p>}
        {progress && <p className="shrink-0 px-4 pt-2 text-sm text-bordo" role="status">{progress}</p>}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-linea bg-papel px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-nowrap sm:px-5">
          {onDelete && <button type="button" disabled={busy || moireIndex!==null} onClick={onDelete} className="btn btn-sm border border-error/40 text-error hover:bg-error/5">Eliminar</button>}
          <button type="button" disabled={busy || moireIndex!==null} onClick={close} className="btn btn-outline ml-auto">Cancelar</button>
          <button type="button" disabled={busy || moireIndex!==null} onClick={save} className="btn btn-primary">{busy ? "Procesando…" : "Guardar"}</button>
        </div>
      </div>
    </div>
  );
}

function L({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>;
}
function Check({ label, v, set }: { label: string; v: boolean; set: (b: boolean) => void }) {
  return <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-[var(--bordo)]" />{label}</label>;
}

