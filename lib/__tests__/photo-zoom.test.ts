import { describe, expect, it } from "vitest";
import { CENTER, FITTED_PHOTO, transformPhoto } from "../photo-zoom";

const portrait = { width: 390, height: 620, photoWidth: 390, photoHeight: 585, maxScale: 7 };
const desktop = { width: 1000, height: 600, photoWidth: 400, photoHeight: 600, maxScale: 4 };

describe("photo viewer zoom", () => {
  it("zooms toward the cursor and returns to the fitted photo", () => {
    const cursor = { x: 80, y: 45 };
    const enlarged = transformPhoto(FITTED_PHOTO, desktop, 3, cursor);

    expect(enlarged).toEqual({ scale: 3, x: -100, y: -90 });
    expect(transformPhoto(enlarged, desktop, 1 / 3, cursor)).toEqual(FITTED_PHOTO);
  });

  it("tracks the moving center of a two-finger pinch", () => {
    const enlarged = transformPhoto(FITTED_PHOTO, portrait, 2, { x: 5, y: -30 }, { x: 20, y: -45 });

    expect(enlarged).toEqual({ scale: 2, x: 10, y: 15 });
  });

  it("bounds panning and stops zooming at the supported limits", () => {
    const enlarged = transformPhoto(FITTED_PHOTO, portrait, 2, CENTER);
    const dragged = transformPhoto(enlarged, portrait, 1, CENTER, { x: 900, y: -900 });

    expect(dragged).toEqual({ scale: 2, x: 195, y: -275 });
    expect(transformPhoto(dragged, portrait, 100, CENTER).scale).toBe(7);
    expect(transformPhoto(dragged, portrait, 0.1, CENTER)).toEqual(FITTED_PHOTO);
  });
});
