# AMOLÍ — Tienda + Panel PWA

Next.js (App Router) + Tailwind. Tienda pública en `/`, panel de la dueña en `/admin` (instalable como PWA).

## Correr
```bash
npm install
npm run dev      # http://localhost:3000
npm test         # lógica de precios, stock y WhatsApp
npm run build && npm start
```

## Fase actual: 100 % local
Los datos viven en **IndexedDB del navegador** (`lib/data/local`). El catálogo demo sale de `lib/seed.ts`.
- Lo que se cargue en `/admin` NO lo ven otras personas hasta migrar a Supabase.
- `/admin` → Ajustes → **Exportar respaldo** para no perder datos.
- Primer ingreso a `/admin`: crea una contraseña (protección local de desarrollo, no seguridad real).

## Configurar antes de mostrar a clientas
`/admin → Ajustes`: número de WhatsApp, SINPE, tarifas de envío, banner y política de cambios.
Pendientes de la marca: fuente **Wintertime** (hoy se usa Cormorant Garamond como sustituto en `app/layout.tsx`), medidas reales de la guía de tallas (`components/SizeGuide.tsx`), fotos y catálogo reales.

## Migrar a Supabase (cuando estén listos)
Toda la UI usa el contrato `Repo` (`lib/data/repository.ts`). Pasos:
1. Crear `lib/data/supabase/repo.ts` que implemente `Repo` (tablas: products, variants, orders, order_items, stock_movements, settings, events).
2. Devolverlo en `lib/data/index.ts` si `NEXT_PUBLIC_DATA_BACKEND === "supabase"`.
3. Reemplazar `lib/auth.ts` por Supabase Auth; fotos a Supabase Storage; RLS: público solo lectura de catálogo.
4. Pasar las páginas de producto a render en servidor (SEO + JSON-LD).

## Dominio (comprado en Shopify)
Se apunta por DNS, sin transferirlo: Shopify → Dominios → DNS. En Vercel: `A @ 76.76.21.21` y `CNAME www cname.vercel-dns.com`. Definir `NEXT_PUBLIC_SITE_URL` con el dominio final.
