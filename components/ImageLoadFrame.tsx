"use client";

import { Star } from "./ui";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type ImageLoadProps = {
  ref: (image: HTMLImageElement | null) => void;
  onLoad: (event: { currentTarget: HTMLImageElement }) => void;
  onError: () => void;
  style: { opacity: number; transition: string };
};

/** Mount with key={src} so a different photo starts a fresh loading cycle. */
export function ImageLoadFrame({ children, onReady, immediate = false }: {
  children: (props: ImageLoadProps) => ReactNode;
  onReady?: (image: HTMLImageElement) => void;
  immediate?: boolean;
}) {
  const container = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(immediate);
  useEffect(() => {
    if (immediate || visible) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "120px", threshold: 0 });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, [immediate, visible]);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const element = useRef<HTMLImageElement | null>(null);
  const completed = useRef(false);
  const callback = useRef(onReady);
  callback.current = onReady;

  const finish = useCallback((image: HTMLImageElement) => {
    // The load event and complete/naturalWidth cover cached and downloaded images.
    // Avoid forcing decoded copies of large originals into memory on iOS.
    if (element.current !== image || !image.complete || !image.naturalWidth || completed.current) return;
    completed.current = true;
    setStatus("ready");
    callback.current?.(image);
  }, []);

  const ref = useCallback((image: HTMLImageElement | null) => {
    element.current = image;
    if (image?.complete) {
      if (image.naturalWidth) void finish(image);
      else setStatus("error");
    }
  }, [finish]);

  useEffect(() => {
    if (status !== "error" || attempt > 0 || !(immediate || visible)) return;
    const retry = window.setTimeout(() => {
      completed.current = false;
      setStatus("loading");
      setAttempt(1);
    }, 900);
    return () => window.clearTimeout(retry);
  }, [status, attempt, immediate, visible]);

  return (
    <span ref={container} className="absolute inset-0 block overflow-hidden" aria-busy={status === "loading"}>
      {(immediate || visible) && <span key={attempt} className="absolute inset-0 block">{children({
        ref,
        onLoad: (event) => { void finish(event.currentTarget); },
        onError: () => setStatus("error"),
        style: { opacity: status === "ready" ? 1 : 0, transition: "opacity 350ms ease" },
      })}</span>}
      {status !== "ready" && (
        <span className={`pointer-events-none absolute inset-0 flex items-center justify-center ${status === "loading" ? "bg-[#4A0F22]" : "bg-[#f4efea]"}`} role="status">
          {status === "loading" ? (
            <>
              <Star size={72} className={`relative max-h-[50%] max-w-[50%] ${immediate || visible ? "twinkle motion-reduce:animate-none" : ""}`} />
              <span className="sr-only">Cargando imagen</span>
            </>
          ) : (
            <span className="px-2 text-center text-xs text-[#39000f]">Imagen no disponible</span>
          )}
        </span>
      )}
      <style>{`@media (prefers-reduced-motion: reduce) { .amoli-image-reveal { transition: none !important; } }`}</style>
    </span>
  );
}
