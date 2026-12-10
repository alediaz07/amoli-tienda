"use client";
import {useEffect,useRef,useState} from "react";
import {prepareProductPhoto,type PreparedPhoto} from "@/lib/product-photo-upload";
import {type MoireOptions,type PhotoRegion} from "@/lib/product-photo-moire";
export function PhotoMoireEditor({photo,existing=false,onApply,onClose}:{photo:PreparedPhoto;existing?:boolean;onApply:(p:PreparedPhoto)=>void;onClose:()=>void}){
  const [mode,setMode]=useState<MoireOptions["mode"]>(photo.moire.mode==="off"?"auto":photo.moire.mode);
  const [strength,setStrength]=useState(photo.moire.strength||25);
  const [region,setRegion]=useState<PhotoRegion|undefined>(photo.moire.region);
  const [original,setOriginal]=useState("");
  const [result,setResult]=useState<PreparedPhoto|null>(null);
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState("");
  const start=useRef<{x:number;y:number}|null>(null);
  useEffect(()=>{const url=URL.createObjectURL(photo.source);setOriginal(url);return()=>URL.revokeObjectURL(url);},[photo.source]);
  const invalidate=()=>setResult(null);
  const point=(event:React.PointerEvent<HTMLDivElement>)=>{
    const r=event.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(event.clientY-r.top)/r.height))};
  };
  const preview=async()=>{
    if(busy)return;
    if(mode==="manual"&&(!region||region.w<0.01||region.h<0.01)){setErr("Marca una zona de la tela arrastrando sobre la foto.");return;}
    setBusy(true);setErr("");setResult(null);
    try{setResult(await prepareProductPhoto(photo.source,{mode,strength:mode==="off"?0:strength,region:mode==="manual"?region:undefined}));}
    catch(error){setErr(error instanceof Error?error.message:"No se pudo procesar.");}
    finally{setBusy(false);}
  };
  return <div className="rounded-xl border border-linea bg-papel p-3 space-y-3" role="region" aria-label="Reducción de moiré">
    <h3 className="font-semibold text-bordo">Reducción de moiré</h3>
    {existing&&<p className="text-xs text-beige">Estás trabajando con la foto publicada, no necesariamente con el original. Para conservar el máximo detalle, usa Reemplazar con el archivo original. Cerrar conserva la foto publicada intacta.</p>}
    <p className="text-xs text-beige">El modo automático es una reducción conservadora de texturas finas, no un detector de prendas. En manual, marca solo la tela afectada para conservar rostro, logotipo y costuras fuera de la zona.</p>
    <fieldset disabled={busy} className="space-y-3">
      <label className="block text-sm text-bordo">Modo<select className="field" value={mode} onChange={event=>{setMode(event.target.value as MoireOptions["mode"]);invalidate();setErr("");}}>
        <option value="off">Desactivado — conservar original cuando sea posible</option><option value="auto">Automático suave</option><option value="manual">Manual — seleccionar zona</option>
      </select></label>
      {mode!=="off"&&<label className="block text-sm text-bordo">Intensidad: {strength}%<input className="block w-full accent-[#39000f]" type="range" min={0} max={100} step={5} value={strength} onChange={event=>{setStrength(Number(event.target.value));invalidate();}}/></label>}
      <div className="grid grid-cols-2 gap-2 items-start">
        <div><p className="text-xs font-semibold text-bordo">Antes ({existing?"foto publicada":"original"})</p>
          <div className="relative select-none" style={{touchAction:mode==="manual"?"none":"auto"}} onPointerDown={event=>{if(mode!=="manual"||busy)return;event.currentTarget.setPointerCapture(event.pointerId);start.current=point(event);invalidate();}} onPointerMove={event=>{if(!start.current||busy)return;const a=start.current,b=point(event);setRegion({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});}} onPointerUp={()=>{start.current=null;}} onPointerCancel={()=>{start.current=null;}}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {original&&<img src={original} alt="Foto original, arrastra para seleccionar la tela" draggable={false} className="block w-full h-auto rounded-lg"/>}
            {mode==="manual"&&region&&<div className="pointer-events-none absolute border-2 border-white ring-1 ring-bordo bg-white/10" style={{left:region.x*100+"%",top:region.y*100+"%",width:region.w*100+"%",height:region.h*100+"%"}}/>}
          </div>
        </div>
        <div><p className="text-xs font-semibold text-bordo">Después {result?"(vista previa)":"(pendiente)"}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result?.preview??photo.preview} alt="Fotografía procesada" className="block w-full h-auto rounded-lg"/>
        </div>
      </div>
      {mode==="manual"&&<p className="text-xs text-beige">Arrastra un rectángulo sobre la tela. Evita incluir detalles que no deseas suavizar.</p>}
      <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-outline btn-sm" onClick={()=>void preview()}>{busy?"Procesando…":"Generar comparación"}</button><button type="button" className="btn btn-primary btn-sm" disabled={!result||busy||(existing&&(mode==="off"||strength===0))} onClick={()=>result&&onApply(result)}>Aplicar a la foto</button><button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cerrar</button></div>
    </fieldset>
    {busy&&<p role="status" className="text-xs text-beige">Procesando comparación…</p>}
    {err&&<p role="alert" className="text-xs text-error">{err}</p>}
    <p className="text-xs text-beige">El archivo original de tu dispositivo no se modifica. Conserva una copia original externa.</p>
  </div>;
}
