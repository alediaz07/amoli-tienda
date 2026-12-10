export type Point = { x: number; y: number };
export type PhotoZoom = Point & { scale: number };

export type ZoomBounds = {
  width: number;
  height: number;
  photoWidth: number;
  photoHeight: number;
  maxScale: number;
};

export const CENTER: Point = { x: 0, y: 0 };
export const FITTED_PHOTO: PhotoZoom = { ...CENTER, scale: 1 };

export function transformPhoto(
  view: PhotoZoom,
  bounds: ZoomBounds,
  factor: number,
  from: Point,
  to: Point = from,
): PhotoZoom {
  const scale = Math.max(1, Math.min(bounds.maxScale, view.scale * factor));
  if (scale === 1) return FITTED_PHOTO;

  const ratio = scale / view.scale;
  const maxX = Math.max(0, (bounds.photoWidth * scale - bounds.width) / 2);
  const maxY = Math.max(0, (bounds.photoHeight * scale - bounds.height) / 2);

  return {
    scale,
    x: Math.max(-maxX, Math.min(maxX, to.x - (from.x - view.x) * ratio)),
    y: Math.max(-maxY, Math.min(maxY, to.y - (from.y - view.y) * ratio)),
  };
}
