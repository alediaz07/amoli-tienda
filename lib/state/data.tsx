"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { preconnect } from "react-dom";
import { getRepo } from "../data";
import type { Repo } from "../data/repository";
import { DEFAULT_SETTINGS } from "../seed";
import type { Product, Settings } from "../types";

interface DataCtx {
  products: Product[];
  settings: Settings;
  loading: boolean;
  error: boolean;
  retryCatalog: () => void;
  repo: Repo;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) preconnect(process.env.NEXT_PUBLIC_SUPABASE_URL, { crossOrigin: "anonymous" });
  const repo = useMemo(() => getRepo(), []);
  const pathname = usePathname();
  const fullCatalog = pathname?.startsWith("/admin") || pathname === "/demo-escaparate";
  const [snapshot, setSnapshot] = useState<{
    products: Product[]; settings: Settings; full: boolean; loading: boolean;
  }>({ products: [], settings: DEFAULT_SETTINGS, full: !!fullCatalog, loading: true });

  const [failedScope, setFailedScope] = useState<boolean | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    let running = false;
    let queued = false;
    const load = async (attempt = 0) => {
      if (!alive) return;
      if (running) { queued = true; return; }
      clearTimeout(retry);
      running = true;
      const request = ++generation;
      // Only the public catalog is bounded; admin may legitimately load large original records.
      const abort = fullCatalog ? undefined : new AbortController();
      controller = abort;
      const deadline = abort ? setTimeout(() => abort.abort(), 10000) : undefined;
      try {
        const [products, settings] = await Promise.all([
          !fullCatalog && repo.listStorefrontProducts
            ? repo.listStorefrontProducts(abort?.signal) : repo.listProducts(),
          repo.getSettings(abort?.signal),
        ]);
        if (alive && request === generation) {
          setSnapshot({ products, settings, full: !!fullCatalog, loading: false });
          setFailedScope(null);
        }
      } catch (error) {
        if (!alive || request !== generation) return;
        if (attempt < 2) retry = setTimeout(() => void load(attempt + 1), 500 * (attempt + 1));
        else {
          setFailedScope(!!fullCatalog);
          console.error("No se pudo cargar el catálogo", error);
        }
      } finally {
        clearTimeout(deadline);
        abort?.abort();
        running = false;
        if (alive && queued) { queued = false; void load(); }
      }
    };
    void load();
    const unsubscribe = repo.subscribe(() => void load());
    const recover = () => { if (document.visibilityState === "visible") void load(); };
    if (!fullCatalog) {
      window.addEventListener("online", recover);
      document.addEventListener("visibilitychange", recover);
    }
    return () => {
      alive = false;
      clearTimeout(retry);
      controller?.abort();
      unsubscribe();
      window.removeEventListener("online", recover);
      document.removeEventListener("visibilitychange", recover);
    };
  }, [repo, fullCatalog, retryToken]);

  const value = useMemo(() => ({
    products: snapshot.full === !!fullCatalog ? snapshot.products : [],
    settings: snapshot.settings,
    loading: snapshot.loading || snapshot.full !== !!fullCatalog,
    error: failedScope === !!fullCatalog,
    retryCatalog: () => { setFailedScope(null); setRetryToken(v => v + 1); },
    repo,
  }), [snapshot, fullCatalog, repo, failedScope]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData fuera de DataProvider");
  return v;
}

export function CatalogLoadError() {
  const { retryCatalog } = useData();
  return <div role="alert" className="mx-auto max-w-lg rounded-xl border border-linea bg-papel p-6 text-center text-bordo">
    <p className="font-semibold">No pudimos cargar el catálogo.</p>
    <p className="mt-2 text-sm">Comprueba tu conexión e inténtalo de nuevo.</p>
    <button type="button" className="btn btn-primary mt-4" onClick={retryCatalog}>Reintentar</button>
  </div>;
}

/** Consulta arbitraria al repo que se refresca ante cualquier cambio. */
export function useRepoQuery<T>(fn: (r: Repo) => Promise<T>, initial: T): { data: T; loading: boolean } {
  const { repo } = useData();
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const run = () =>
      fn(repo).then((d) => {
        if (alive) {
          setData(d);
          setLoading(false);
        }
      });
    void run();
    const off = repo.subscribe(() => void run());
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo]);
  return { data, loading };
}

