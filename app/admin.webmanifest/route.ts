export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      name: "AMOLÍ · Panel",
      short_name: "AMOLÍ Admin",
      description: "Administración de pedidos e inventario de AMOLÍ",
      id: "/admin",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      orientation: "portrait",
      background_color: "#39000f",
      theme_color: "#39000f",
      lang: "es-CR",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
