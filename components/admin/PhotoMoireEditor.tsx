"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";
import {prepareProductPhoto,type PreparedPhoto} from "@/lib/product-photo-upload";
import {type MoireOptions,type BrushStroke,type BrushPoint} from "@/lib/product-photo-moire";
import {fitPhotoViewport} from "@/lib/product-photo-viewport";
export function PhotoMoireEditor({photo,existing=false,onApply,onClose}:{photo:PreparedPhoto;existing?:boolean;onApply:(p:PreparedPhoto)=>void;onClose:()=>void}){
 const [mode,setMode]=useState<MoireOptions["mode"]>(photo.moire.mode==="off"?"auto":photo.moire.mode);
 const [strength,setStrength]=useState(photo.moire.strength||60);
 const [strokes,setStrokes]=useState<BrushStroke[]>(photo.moire.strokes??[]);
 const [radius,setRadius]=useState(.045);
 const [original,setOriginal]=useState("");
 const [comparisonUrl,setComparisonUrl]=useState("");
 const [result,setResult]=useState<PreparedPhoto|null>(null);
 const [zoom,setZoom]=useState(100);
 const [split,setSplit]=useState(50);
 const [tool,setTool]=useState<"paint"|"compare">("paint");
 const [busy,setBusy]=useState(false);
 const [err,setErr]=useState("");
 const active=useRef<BrushStroke|null>(null),busyRef=useRef(false);
 const width=photo.originalWidth,height=photo.originalHeight;
 const viewportRef=useRef<HTMLDivElement>(null);
 const [viewport,setViewport]=useState({width:0,height:0});
 useEffect(()=>{
  const el=viewportRef.current;if(!el)return;
  const measure=()=>setViewport({width:el.clientWidth,height:el.clientHeight});
  measure();const observer=new ResizeObserver(measure);observer.observe(el);
  return()=>observer.disconnect();
 },[]);
 const fitted=fitPhotoViewport(width,height,viewport.width,viewport.height);
 const displayWidth=fitted.width*zoom/100,displayHeight=fitted.height*zoom/100;
 const resetZoom=()=>{setZoom(100);viewportRef.current?.scrollTo({left:0,top:0});};
 const beginPaint=()=>{setTool("paint");resetZoom();};
 useEffect(()=>{const url=URL.createObjectURL(photo.source);setOriginal(url);return()=>URL.revokeObjectURL(url);},[photo.source]);
 useEffect(()=>{
  if(!result)return;
  const url=URL.createObjectURL(result.full);
  setComparisonUrl(url);
  return()=>URL.revokeObjectURL(url);
 },[result]);
 const invalidate=()=>{setResult(null);setErr("");};
 const point=(event:PointerEvent<HTMLDivElement>):BrushPoint=>{
  const r=event.currentTarget.getBoundingClientRect();
  return {x:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(event.clientY-r.top)/r.height))};
 };
 const paint=mode==="manual"&&tool==="paint"&&!busy;
 const finish=()=>{active.current=null;};
 const preview=async()=>{
  if(busyRef.current)return;
  if(mode==="manual"&&!strokes.some(s=>s.points.length)){setErr("Pinta la zona de tela que quieres corregir.");return;}
  busyRef.current=true;setBusy(true);setErr("");setResult(null);
  try{
   const next=await prepareProductPhoto(photo.source,{mode,strength:mode==="off"?0:strength,strokes:mode==="manual"?strokes:undefined});
   setResult(next);setTool("compare");setSplit(50);
  }catch(error){setErr(error instanceof Error?error.message:"No se pudo procesar.");}
  finally{busyRef.current=false;setBusy(false);}
 };
 const stats=result?.moireStats;
 return <div className="rounded-xl border border-linea bg-papel p-3 space-y-3" role="region" aria-label="Reducción de moiré multiescala">
 <h3 className="font-semibold text-bordo">Antimoiré multiescala</h3>
 {existing&&<p className="text-xs text-beige">Estás trabajando con la foto publicada. Para máxima calidad utiliza el original. Cerrar no modifica la foto.</p>}
 <p className="text-xs text-beige">El filtro reduce texturas de distintas escalas. Para proteger detalles, pinta únicamente la tela afectada; no es detección por IA.</p>
 <fieldset disabled={busy} className="min-w-0 space-y-3">
 <label className="block text-sm text-bordo">Modo<select className="field" value={mode} onChange={e=>{setMode(e.target.value as MoireOptions["mode"]);beginPaint();invalidate();}}><option value="off">Desactivado</option><option value="auto">Automático multiescala</option><option value="manual">Manual — pincel localizado</option></select></label>
 {mode!=="off"&&<label className="block text-sm text-bordo">Intensidad: {strength}%<input className="block w-full accent-[#39000f]" type="range" min={0} max={100} step={5} value={strength} onChange={e=>{setStrength(Number(e.target.value));invalidate();}}/></label>}
 {mode==="manual"&&<div className="space-y-2">
 <label className="block text-sm text-bordo">Tamaño del pincel: {Math.round(radius*200)}% del lado corto<input className="block w-full accent-[#39000f]" type="range" min={.01} max={.15} step={.005} value={radius} onChange={e=>setRadius(Number(e.target.value))}/></label>
 <div className="flex flex-wrap gap-2"><button type="button" aria-pressed={tool==="paint"} className="btn btn-outline btn-sm" onClick={beginPaint}>Pintar tela</button><button type="button" aria-pressed={tool==="compare"} className="btn btn-outline btn-sm" onClick={()=>setTool("compare")}>Comparar / desplazar</button><button type="button" className="btn btn-outline btn-sm" disabled={!strokes.length} onClick={()=>{setStrokes(s=>s.slice(0,-1));invalidate();}}>Deshacer pincelada</button><button type="button" className="btn btn-outline btn-sm" disabled={!strokes.length} onClick={()=>{setStrokes([]);invalidate();}}>Limpiar selección</button></div>
 <p className="text-xs text-beige">La foto se ajusta completa al espacio disponible. Amplía solo si lo necesitas; para desplazarte al ampliar, cambia a Comparar / desplazar.</p>
 </div>}
 <div className="flex items-end gap-2"><label className="min-w-0 flex-1 text-sm text-bordo">Zoom: {zoom===100?"Ajustar foto completa":zoom+"%"}<input className="block w-full accent-[#39000f]" type="range" min={50} max={400} step={25} value={zoom} onChange={e=>{const next=Number(e.target.value);setZoom(next);if(next<=100)viewportRef.current?.scrollTo({left:0,top:0});}}/></label><button type="button" className="btn btn-outline btn-sm shrink-0" onClick={resetZoom}>Ver completa</button></div>
 <div className="flex justify-between text-xs font-semibold text-bordo"><span>Antes</span><span>{result?"Después":"Genera la comparación"}</span></div>
 <div ref={viewportRef} className="w-full min-w-0 overflow-auto overscroll-contain rounded-lg border border-linea bg-arena" style={{height:"clamp(200px,48svh,540px)"}}>
 <div className="grid place-items-center" style={{width:Math.max(viewport.width,displayWidth),height:Math.max(viewport.height,displayHeight)}}>
 <div className="relative select-none shrink-0" style={{width:displayWidth,height:displayHeight,touchAction:paint?"none":"auto"}} onPointerDown={e=>{
  if(!paint)return;e.currentTarget.setPointerCapture(e.pointerId);const stroke={radius,points:[point(e)]};active.current=stroke;setStrokes(s=>[...s,stroke]);invalidate();
 }} onPointerMove={e=>{
  const stroke=active.current;if(!paint||!stroke)return;const p=point(e),last=stroke.points.at(-1);
  if(last&&Math.hypot(last.x-p.x,last.y-p.y)<.002)return;
  const next={...stroke,points:[...stroke.points,p]};active.current=next;setStrokes(s=>[...s.slice(0,-1),next]);
 }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
 {/* eslint-disable-next-line @next/next/no-img-element */}
 {original&&<img src={original} alt="Antes de la corrección" draggable={false} className="absolute inset-0 h-full w-full object-contain"/>}
 {/* eslint-disable-next-line @next/next/no-img-element */}
 {result&&comparisonUrl&&tool==="compare"&&<img src={comparisonUrl} alt="Después de la corrección" draggable={false} className="absolute inset-0 h-full w-full object-contain" style={{clipPath:`inset(0 0 0 ${split}%)`}}/>}
 {result&&tool==="compare"&&<div className="absolute inset-y-0 w-0.5 bg-white shadow pointer-events-none" style={{left:split+"%"}}/>}
 {mode==="manual"&&tool==="paint"&&<svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 h-full w-full" style={{opacity:.45}}>
 {strokes.map((stroke,i)=>{const r=stroke.radius*Math.min(width,height);const first=stroke.points[0];return <g key={i} fill="#e2a2bf" stroke="#e2a2bf" strokeWidth={2*r} strokeLinecap="round" strokeLinejoin="round">{first&&stroke.points.length===1?<circle cx={first.x*width} cy={first.y*height} r={r} stroke="none"/>:<polyline fill="none" points={stroke.points.map(p=>`${p.x*width},${p.y*height}`).join(" ")}/>}</g>})}
 </svg>}
 </div></div></div>
 {result&&tool==="compare"&&<label className="block text-sm text-bordo">Deslizador antes / después<input aria-label="Comparar antes y después" className="block w-full accent-[#39000f]" type="range" min={0} max={100} value={split} onChange={e=>setSplit(Number(e.target.value))}/></label>}
 {stats&&<div className="rounded-lg border border-linea p-2 text-xs text-bordo" role="status"><p>Píxeles modificados (diferencia de 3 o más niveles RGB): {stats.percent.toFixed(2)}% de la zona · {stats.changed.toLocaleString("es-CR")}</p><p>Cambio medio por canal: {stats.meanDelta.toFixed(2)} / 255. Medido antes de comprimir.</p>{stats.percent<1&&<p>La corrección es leve: prueba una intensidad mayor o una zona más precisa. No es una medida directa de eliminación del moiré.</p>}</div>}
 <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-outline btn-sm" onClick={()=>void preview()}>{busy?"Procesando…":"Generar comparación"}</button><button type="button" className="btn btn-primary btn-sm" disabled={!result||busy||(existing&&(mode==="off"||strength===0))} onClick={()=>result&&onApply(result)}>Aplicar a la foto</button><button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cerrar</button></div>
 </fieldset>
 {busy&&<p role="status" className="text-xs text-beige">Procesando las tres escalas…</p>}
 {err&&<p role="alert" className="text-xs text-error">{err}</p>}
 <p className="text-xs text-beige">Conserva el original fuera de la tienda. El filtro puede suavizar detalles de la tela; compara antes de guardar.</p>
 </div>;
}
