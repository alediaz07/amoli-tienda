import type { Repo } from "./repository";
import { getLocalRepo } from "./local/repo";
import { useSupabaseBackend } from "./supabase/client";
import { getSupabaseRepo } from "./supabase/repo";

/**
 * Punto único de acceso a datos.
 * NEXT_PUBLIC_DATA_BACKEND=supabase usa Supabase; sin esa variable, IndexedDB local.
 */
export function getRepo(): Repo {
  return useSupabaseBackend ? getSupabaseRepo() : getLocalRepo();
}
