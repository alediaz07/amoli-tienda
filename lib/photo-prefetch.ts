import { galleryProductPhoto } from "./gallery-product-photos";

/** Never prefetch a whole gallery or create decoded Image objects. */
export function nextGalleryPhoto(photos: readonly string[], index: number, wrap = false): string | undefined {
  if (photos.length < 2 || index < 0 || index >= photos.length) return undefined;
  const candidate = photos[index + 1] ?? (wrap ? photos[0] : undefined);
  return candidate && candidate !== photos[index] ? candidate : undefined;
}

export function nextPhotoRequest(current: string, next: string, selected: string): string | undefined {
  if (!next.startsWith("https://") || current === next) return undefined;
  const currentPreview = galleryProductPhoto(current);
  const nextPreview = galleryProductPhoto(next);
  if (!nextPreview) return next;
  // Match the actual existing responsive candidate, rather than fetching an unnecessary original.
  const currentWidth = currentPreview?.srcSet?.split(",").map(v => v.trim().split(/\s+/)).find(([url]) => url === selected)?.[1];
  return nextPreview.srcSet?.split(",").map(v => v.trim().split(/\s+/)).find(([, width]) => width === currentWidth)?.[0] ?? nextPreview.src;
}

type Connection = { saveData?: boolean; effectiveType?: string; downlink?: number };
export function canWarmPhoto(width: number, connection?: Connection, memory?: number, coarse = false): boolean {
  return !coarse && width >= 1024 && !connection?.saveData && (!connection?.effectiveType || connection.effectiveType === "4g") &&
    (connection?.downlink === undefined || connection.downlink >= 5) && (memory === undefined || memory >= 4);
}

let active: HTMLLinkElement | undefined;
const warmed = new Map<string, number>();

export function warmNextPhoto(image: HTMLImageElement, current: string, next: string): () => void {
  const url = nextPhotoRequest(current, next, image.currentSrc || image.src);
  if (!url) return () => {};
  let clean = () => {};
  const timer = window.setTimeout(() => {
    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    if (document.hidden || !image.isConnected || active || !canWarmPhoto(window.innerWidth, nav.connection, nav.deviceMemory, window.matchMedia("(pointer: coarse)").matches)) return;
    const rect = image.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.width <= 0 || rect.height <= 0) return;
    const recent = warmed.get(url);
    if (recent !== undefined && Date.now() - recent < 300000) return;
    const link = document.createElement("link");
    if (!link.relList.supports("prefetch")) return;
    link.rel = "prefetch";
    link.as = "image";
    link.href = url;
    link.setAttribute("fetchpriority", "low");
    active = link;
    let deadline = 0;
    clean = () => {
      window.clearTimeout(deadline);
      link.onload = null;
      link.onerror = null;
      link.remove();
      if (active === link) active = undefined;
    };
    link.onload = () => {
      warmed.set(url, Date.now());
      if (warmed.size > 24) warmed.delete(warmed.keys().next().value!);
      clean();
    };
    link.onerror = clean;
    deadline = window.setTimeout(clean, 15000);
    document.head.appendChild(link);
  }, 800);
  return () => { window.clearTimeout(timer); clean(); };
}
