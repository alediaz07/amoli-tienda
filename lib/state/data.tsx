"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { getRepo } from "../data";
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
  const pathname = usePathname();
  const fullCatalog = pathname?.startsWith("/admin") || pathname === "/demo-escaparate";
  const [snapshot, setSnapshot] = useState<{
    products: Product[]; settings: Settings; full: boolean; loading: boolean;
  }>({ products: [], settings: DEFAULT_SETTINGS, full: !!fullCatalog, loading: true });

  useEffect(() => {
    let alive = true;
    let generation = 0;
    const load = async () => {
      const request = ++generation;
      try {
        const [products, settings] = await Promise.all([
          !fullCatalog && repo.listStorefrontProducts
            ? repo.listStorefrontProducts() : repo.listProducts(),
          repo.getSettings(),
        ]);
        if (alive && request === generation) {
          setSnapshot({ products, settings, full: !!fullCatalog, loading: false });
        }
      } catch (error) {
        console.error("No se pudo cargar el catálogo", error);
      }
    };
    void load();
    const unsubscribe = repo.subscribe(() => void load());
    return () => { alive = false; unsubscribe(); };
  }, [repo, fullCatalog]);

  const value = useMemo(() => ({
    products: snapshot.full === !!fullCatalog ? snapshot.products : [],
    settings: snapshot.settings,
    loading: snapshot.loading || snapshot.full !== !!fullCatalog,
    repo,
  }), [snapshot, fullCatalog, repo]);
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
