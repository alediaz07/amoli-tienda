import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isCatalogPreview } from "../preview-mode";

let client: SupabaseClient | null = null;

/** Cliente único de Supabase (clave pública: la seguridad la dan las políticas RLS). */
export function getSupabase(): SupabaseClient {
  if (isCatalogPreview) throw new Error("Vista de desarrollo: Supabase de producción es solo lectura mediante la copia de catálogo.");
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    client = createClient(url, key);
  }
  return client;
}

export const useSupabaseBackend = !isCatalogPreview && process.env.NEXT_PUBLIC_DATA_BACKEND === "supabase";
