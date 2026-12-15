"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";

type ImageLoadProps = {
  ref: (image: HTMLImageElement | null) => void;
  onLoad: (event: { currentTarget: HTMLImageElement }) => void;
  onError: () => void;
  style: { opacity: number; transition: string };
};

/** Mount with key={src} so a different photo starts a fresh loading cycle. */
export function ImageLoadFrame({ children, onReady }: {
  children: (props: ImageLoadProps) => ReactNode;
  onReady?: () => void;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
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
    callback.current?.();
  }, []);

  const ref = useCallback((image: HTMLImageElement | null) => {
    element.current = image;
    if (image?.complete) {
      if (image.naturalWidth) void finish(image);
      else setStatus("error");
    }
  }, [finish]);

  return (
    <span className="absolute inset-0 block overflow-hidden" aria-busy={status === "loading"}>
      {children({
        ref,
        onLoad: (event) => { void finish(event.currentTarget); },
        onError: () => setStatus("error"),
        style: { opacity: status === "ready" ? 1 : 0, transition: "opacity 350ms ease" },
      })}
      {status !== "ready" && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#f4efea]" role="status">
          {status === "loading" ? (
            <>
              <span aria-hidden="true" className="h-7 w-7 animate-spin rounded-full border-2 border-[#39000f]/15 border-t-[#39000f] motion-reduce:animate-none" />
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
