"use client";
import { useEffect, useRef, useState } from "react";
export function NativePhotoViewer({src,alt,onClose}:{src:string;alt:string;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [width,setWidth]=useState<number>();
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();onClose();}} className="m-auto max-h-[92dvh] w-[94vw] max-w-none rounded-xl bg-white p-0 text-bordo">
    <div className="flex items-center justify-between gap-2 p-3"><span className="text-xs">Detalle a resolución nativa · desplaza la fotografía</span><button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cerrar</button></div>
    <div className="max-h-[75dvh] overflow-auto bg-arena">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} onLoad={e=>setWidth(e.currentTarget.naturalWidth/(window.devicePixelRatio||1))} className="block h-auto max-w-none" style={{width:width??"auto"}}/>
    </div>
    <p className="p-2 text-xs">El zoom del navegador y la pantalla pueden alterar la correspondencia de píxeles.</p>
  </dialog>;
}
