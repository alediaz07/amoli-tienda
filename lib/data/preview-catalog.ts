import { DEFAULT_SETTINGS } from "../seed";
import type { Product, Settings } from "../types";

// This is the public, anonymous catalog key, NOT a secret/service-role key.
// The preview never signs in to production and only issues explicit GET requests.
const SOURCE = "https://ucdpmpwnvwzujqlhldci.supabase.co/rest/v1";
const PUBLIC_KEY = "sb_publishable_00dkng80SUwkG3mgy2rV4A_3hwX_oRy";
type ProductRow = { id: string; data: Product; created_at: number };
type SettingsRow = { data: Settings };
export async function fetchPreviewCatalog(fetcher: typeof fetch = fetch): Promise<{ products: Product[]; settings: Settings }> {
  const read = async <T>(path: string): Promise<T> => {
    const response = await fetcher(SOURCE + path, {
      method: "GET", headers: { apikey: PUBLIC_KEY, Accept: "application/json" },
      credentials: "omit", cache: "no-store",
    });
    if (!response.ok) throw new Error("No se pudo sincronizar el catálogo (" + response.status + ").");
    return await response.json() as T;
  };
  // Read one page at a time; the public data API may enforce a row limit.
  const products: Product[] = [];
  for (let offset = 0; ; offset += 100) {
    const rows = await read<ProductRow[]>("/products?select=id,data,created_at&order=created_at.asc,id.asc&limit=100&offset=" + offset);
    if (!Array.isArray(rows)) throw new Error("Catálogo no válido.");
    for (const row of rows) {
      if (!row.id || !row.data || !Array.isArray(row.data.images) || !Array.isArray(row.data.variants)) throw new Error("Producto no válido.");
      products.push({ ...row.data, id: row.id });
    }
    if (rows.length < 100) break;
  }
  if (!products.length) throw new Error("El catálogo de producción está vacío; no se reemplazará la copia de prueba.");
  const rows = await read<SettingsRow[]>("/settings?select=data&id=eq.main");
  if (!rows[0]?.data) throw new Error("No se encontraron los ajustes del catálogo.");
  const source = rows[0].data;
  // Explicit allowlist. Never copy admin credentials, customers, orders or analytics.
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    brandName: source.brandName, whatsappNumber: source.whatsappNumber,
    instagram: source.instagram, email: source.email, shipping: source.shipping,
    sinpeNumber: source.sinpeNumber, sinpeName: source.sinpeName, bankAccount: source.bankAccount,
    promoBanner: source.promoBanner, returnPolicy: source.returnPolicy, siteImages: source.siteImages,
  };
  return { products, settings };
}
