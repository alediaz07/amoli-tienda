"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getRepo } from "../data";
import { isCatalogPreview } from "../data/preview-mode";
import type { Repo } from "../data/repository";
import { DEFAULT_SETTINGS } from "../seed";
import type { Product, Settings } from "../types";

interface DataCtx {
  products: Product[];
  settings: Settings;
  loading: boolean;
  repo: Repo;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const repo = useMemo(() => getRepo(), []);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [p, s] = await Promise.all([repo.listProducts(), repo.getSettings()]);
    setProducts(p);
    setSettings(s);
    setLoading(false);
  }, [repo]);

  useEffect(() => {
    const run = () => void load().then(() => setPreviewError(null)).catch(error => {
      if (isCatalogPreview) setPreviewError(error instanceof Error ? error.message : "No se pudo sincronizar.");
      else console.error(error);
    });
    run();
    return repo.subscribe(run);
  }, [repo, load]);

  const value = useMemo(() => ({ products, settings, loading, repo }), [products, settings, loading, repo]);
  if (isCatalogPreview && previewError) return <div className="mx-auto max-w-xl p-8 text-bordo" role="alert"><p>{previewError}</p><button className="btn btn-outline mt-4" onClick={() => window.location.reload()}>Reintentar sincronización</button></div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData fuera de DataProvider");
  return v;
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
