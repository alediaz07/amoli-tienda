/** Browser encoder settings shared by preview and Storage upload. */
export const PRODUCT_PHOTO_PROFILE = {
  fullSide: 2400, fullQualities: [0.95, 0.93, 0.91, 0.90], fullTarget: 500_000,
  thumbSide: 600, thumbQualities: [0.85, 0.80, 0.75], thumbTarget: 60_000,
} as const;
export function photoDimensions(width: number, height: number, maxSide: number) {
  if (![width, height, maxSide].every(x => Number.isFinite(x) && x >= 1)) throw new Error("Dimensiones inválidas.");
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}
