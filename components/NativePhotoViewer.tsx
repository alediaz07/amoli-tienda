"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { fitPhotoViewport } from "@/lib/product-photo-viewport";
import { CENTER, FITTED_PHOTO, transformPhoto, type Point, type ZoomBounds } from "@/lib/photo-zoom";

const EMPTY_BOUNDS: ZoomBounds = { width: 0, height: 0, photoWidth: 0, photoHeight: 0, maxScale: 1 };
const ZOOM_STEP = 1.25;

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function NativePhotoViewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const boundsRef = useRef(EMPTY_BOUNDS);
  const [bounds, setBounds] = useState(EMPTY_BOUNDS);
  const [view, setView] = useState(FITTED_PHOTO);

  function applyZoom(factor: number, from = CENTER, to = from) {
    const currentBounds = boundsRef.current;
    setView((current) => transformPhoto(current, currentBounds, factor, from, to));
  }

  function measure() {
    const area = viewport.current;
    const photo = image.current;
    if (!area || !photo?.naturalWidth) return;

    const { clientWidth: width, clientHeight: height } = area;
    const fit = fitPhotoViewport(photo.naturalWidth, photo.naturalHeight, width, height);
    if (!fit.width) return;

    const nextBounds = {
      width,
      height,
      photoWidth: fit.width,
      photoHeight: fit.height,
      maxScale: Math.max(3, photo.naturalWidth / (fit.width * window.devicePixelRatio)),
    };
    boundsRef.current = nextBounds;
    setBounds(nextBounds);
    setView((current) => transformPhoto(current, nextBounds, 1, CENTER));
  }

  useEffect(() => {
    const modal = dialog.current;
    const area = viewport.current;
    if (!modal || !area) return;
    modal.showModal();

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = area.getBoundingClientRect();
      const anchor = {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      };
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
      const delta = Math.max(-160, Math.min(160, event.deltaY * multiplier));
      applyZoom(Math.exp(-delta * 0.002), anchor);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(area);
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      area.removeEventListener("wheel", onWheel);
      modal.close();
    };
  }, []);

  function startPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) return;

    const next = { x: event.clientX, y: event.clientY };
    active.set(event.pointerId, next);
    const other = Array.from(active.entries()).find(([id]) => id !== event.pointerId)?.[1];
    if (!other) {
      applyZoom(1, CENTER, { x: next.x - previous.x, y: next.y - previous.y });
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const from = midpoint(previous, other);
    const to = midpoint(next, other);
    const before = Math.hypot(previous.x - other.x, previous.y - other.y);
    const after = Math.hypot(next.x - other.x, next.y - other.y);
    applyZoom(
      before > 1 && after > 1 ? after / before : 1,
      { x: from.x - center.x, y: from.y - center.y },
      { x: to.x - center.x, y: to.y - center.y },
    );
  }

  function endPointer(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Zoom de la foto"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-auto h-[85dvh] w-[94vw] max-w-none rounded-xl bg-white p-0 text-bordo"
    >
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-outline btn-sm" aria-label="Reducir zoom" disabled={view.scale <= 1} onClick={() => applyZoom(1 / ZOOM_STEP)}>−</button>
            <span className="min-w-12 text-center text-sm tabular-nums">{Math.round(view.scale * 100)}%</span>
            <button type="button" className="btn btn-outline btn-sm" aria-label="Aumentar zoom" disabled={view.scale >= bounds.maxScale} onClick={() => applyZoom(ZOOM_STEP)}>+</button>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cerrar</button>
        </div>
        <div
          ref={viewport}
          className={`relative touch-none select-none overflow-hidden bg-arena ${view.scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
          onPointerDown={startPointer}
          onPointerMove={movePointer}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onLostPointerCapture={endPointer}
        >
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={image}
              src={src}
              alt={alt}
              draggable={false}
              onLoad={measure}
              className="block max-h-none max-w-none"
              style={{
                width: bounds.photoWidth,
                height: bounds.photoHeight,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
              }}
            />
          </div>
        </div>
        <p className="px-3 py-2 text-xs">Usa dos dedos o la rueda del mouse para ajustar el zoom. Arrastra para mover la foto.</p>
      </div>
    </dialog>
  );
}
