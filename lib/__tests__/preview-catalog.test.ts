import { describe, expect, it, vi } from "vitest";
import { fetchPreviewCatalog } from "../data/preview-catalog";
describe("isolated preview catalog", () => {
  it("reads only products and settings; preserves photos, color and stock and excludes credentials", async () => {
    const product = { id: "p4", name: "MANGAS LUX", images: ["data:image/jpeg;base64,abc"], variants: [{ color: "Dusty pink", stock: 3 }] };
    const mock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify([{ id: "p4", data: product }])))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ data: { brandName: "AMOLÍ", adminPasswordHash: "private", adminSalt: "private" } }])));
    const result = await fetchPreviewCatalog(mock);
    expect(result.products[0]).toEqual(product);
    expect(result.settings.adminPasswordHash).toBeUndefined();
    expect(result.settings.adminSalt).toBeUndefined();
    expect(mock.mock.calls.every(([url, options]) => typeof url === "string" && /\/rest\/v1\/(products|settings)\?/.test(url) && options?.method === "GET" && options.credentials === "omit")).toBe(true);
  });
  it("fails rather than silently replacing the copy with demo products on API errors", async () => {
    const mock = vi.fn<typeof fetch>().mockResolvedValue(new Response("", {status: 503}));
    await expect(fetchPreviewCatalog(mock)).rejects.toThrow("503");
  });
  it("rejects an empty snapshot", async () => {
    const mock = vi.fn<typeof fetch>().mockResolvedValue(new Response("[]"));
    await expect(fetchPreviewCatalog(mock)).rejects.toThrow("vacío");
  });
});
