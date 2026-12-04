"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { IconBag, IconBox, IconChart, IconLogout, IconSettings, IconTag, IconUsers, Star } from "@/components/ui";
import { endSession, hashPassword, isSessionActive, newSalt, startSession } from "@/lib/auth";
import { getSupabase, useSupabaseBackend } from "@/lib/data/supabase/client";
import { getSupabaseRepo } from "@/lib/data/supabase/repo";
import { useData, useRepoQuery } from "@/lib/state/data";

type Gate = "loading" | "setup" | "login" | "ok";

const NAV = [
  { href: "/admin", label: "Panel", Icon: IconChart },
  { href: "/admin/pedidos", label: "Pedidos", Icon: IconBag },
  { href: "/admin/inventario", label: "Inventario", Icon: IconBox },
  { href: "/admin/productos", label: "Productos", Icon: IconTag },
  { href: "/admin/clientas", label: "Clientas", Icon: IconUsers },
  { href: "/admin/ajustes", label: "Ajustes", Icon: IconSettings },
];

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { settings, loading, repo } = useData();
  const [gate, setGate] = useState<Gate>("loading");

  useEffect(() => {
    if (!useSupabaseBackend) return;
    const sb = getSupabase();
    const apply = async (hasSession: boolean) => {
      if (hasSession) await getSupabaseRepo().seedIfEmpty();
      setGate(hasSession ? "ok" : "login");
    };
    void sb.auth.getSession().then(({ data }) => apply(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => void apply(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (useSupabaseBackend) return;
    if (loading) return;
    if (!settings.adminPasswordHash) setGate("setup");
    else setGate(isSessionActive() ? "ok" : "login");
  }, [loading, settings.adminPasswordHash]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => {});
    }
  }, []);

  if (gate === "loading") {
    return <div className="flex min-h-dvh items-center justify-center bg-bordo"><Star size={56} className="twinkle" /></div>;
  }
  if (gate === "setup" || gate === "login") {
    return (
      <AuthScreen
        mode={gate}
        withEmail={useSupabaseBackend}
        defaultEmail={settings.email}
        onSubmit={async (pwd, email) => {
          if (useSupabaseBackend) {
            const { error } = await getSupabase().auth.signInWithPassword({ email: email ?? "", password: pwd });
            return error ? "Correo o contraseña incorrectos" : null;
          }
          if (gate === "setup") {
            const salt = newSalt();
            await repo.saveSettings({ ...settings, adminSalt: salt, adminPasswordHash: await hashPassword(pwd, salt) });
            startSession();
            setGate("ok");
            return null;
          }
          const ok = (await hashPassword(pwd, settings.adminSalt ?? "")) === settings.adminPasswordHash;
          if (!ok) return "Contraseña incorrecta";
          startSession();
          setGate("ok");
          return null;
        }}
      />
    );
  }
  return <Frame onLogout={() => { if (useSupabaseBackend) void getSupabase().auth.signOut(); endSession(); setGate("login"); }}>{children}</Frame>;
}

function AuthScreen({ mode, onSubmit, withEmail, defaultEmail }: { mode: "setup" | "login"; onSubmit: (p: string, email?: string) => Promise<string | null>; withEmail?: boolean; defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "setup") {
      if (pwd.length < 6) return setErr("Usa al menos 6 caracteres.");
      if (pwd !== pwd2) return setErr("Las contraseñas no coinciden.");
    }
    setBusy(true);
    setErr(await onSubmit(pwd, email));
    setBusy(false);
  };

  return (
    <div className="pattern-petals flex min-h-dvh items-center justify-center bg-bordo px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-crema p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <Logo height={56} href={null} />
          <h1 className="font-display mt-5 text-3xl text-bordo">{mode === "setup" ? "Crea tu contraseña" : "Bienvenida"}</h1>
          <p className="mt-2 text-sm text-beige">
            {mode === "setup" ? "Es la primera vez. Elige una contraseña para proteger el panel." : "Ingresa tu contraseña para administrar AMOLÍ."}
          </p>
        </div>
        <div className="mt-6 space-y-4">
          {withEmail && (
            <label className="block">
              <span className="label">Correo</span>
              <input type="email" className="field" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          <label className="block">
            <span className="label">Contraseña</span>
            <input type="password" className="field" autoFocus={!withEmail} autoComplete={mode === "setup" ? "new-password" : "current-password"} value={pwd} onChange={(e) => setPwd(e.target.value)} />
          </label>
          {mode === "setup" && (
            <label className="block">
              <span className="label">Repite la contraseña</span>
              <input type="password" className="field" autoComplete="new-password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} />
            </label>
          )}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-primary w-full" disabled={busy || !pwd || (withEmail && !email)}>{mode === "setup" ? "Crear y entrar" : "Entrar"}</button>
        </div>
        {!withEmail && <p className="mt-5 text-center text-[0.7rem] text-beige">Acceso local de desarrollo. Al lanzar se cambia por inicio de sesión seguro.</p>}
      </form>
    </div>
  );
}

function Frame({ children, onLogout }: { children: React.ReactNode; onLogout: () => void }) {
  const path = usePathname();
  const { data: orders } = useRepoQuery((r) => r.listOrders(), []);
  const pending = orders.filter((o) => o.status === "pendiente").length;
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const mobileNav = NAV;

  return (
    <div className="min-h-dvh bg-[#f4eee9] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* Sidebar escritorio */}
      <aside className="no-print sticky top-0 hidden h-dvh flex-col bg-bordo p-5 text-white lg:flex">
        <Logo variant="white" height={48} href="/admin" />
        <p className="eyebrow mt-3 !text-oro">Panel de administración</p>
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${active(href) ? "bg-white/12 text-oro-claro" : "text-white/75 hover:bg-white/8 hover:text-white"}`}>
              <Icon width={20} height={20} /> {label}
              {href === "/admin/pedidos" && pending > 0 && <span className="ml-auto rounded-full bg-oro px-2 py-0.5 text-[0.7rem] font-bold text-bordo">{pending}</span>}
            </Link>
          ))}
        </nav>
        {installEvt && (
          <button onClick={() => installEvt.prompt()} className="btn btn-metal btn-sm mb-3">Instalar app</button>
        )}
        <Link href="/" target="_blank" className="mb-2 rounded-xl px-4 py-2.5 text-sm text-white/70 hover:text-white">Ver tienda ↗</Link>
        <button onClick={onLogout} className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-white/70 hover:text-white">
          <IconLogout width={18} height={18} /> Salir
        </button>
      </aside>

      <div className="min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Barra superior móvil */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between bg-bordo px-4 py-3 text-white lg:hidden">
          <Logo variant="white" height={32} href="/admin" />
          <div className="flex items-center gap-2">
            {installEvt && <button onClick={() => installEvt.prompt()} className="btn btn-metal btn-sm">Instalar</button>}
            <button onClick={onLogout} aria-label="Salir" className="p-2"><IconLogout width={20} height={20} /></button>
          </div>
        </header>
        <div className="mx-auto max-w-6xl p-4 md:p-8">{children}</div>
      </div>

      {/* Tab bar móvil */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-linea bg-papel pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Panel">
        {mobileNav.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`relative flex flex-col items-center gap-1 px-0.5 py-2.5 text-[0.56rem] sm:text-[0.7rem] font-medium ${active(href) ? "text-bordo" : "text-beige"}`}>
            <Icon width={22} height={22} />
            {label}
            {href === "/admin/pedidos" && pending > 0 && <span className="absolute right-[26%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-bordo px-1 text-[0.6rem] font-bold text-white">{pending}</span>}
            {active(href) && <span className="bg-metal absolute inset-x-3 top-0 h-0.5 rounded-full" />}
          </Link>
        ))}
      </nav>
    </div>
  );
}
