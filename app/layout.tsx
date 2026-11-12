import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import { CartProvider } from "@/lib/state/cart";
import { DataProvider } from "@/lib/state/data";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

// Sustituto provisional de Wintertime (fuente de marca, licencia aparte).
// Para usar la original: colocar el archivo en /public/fonts y cambiar por next/font/local.
const display = Cormorant_Garamond({
  variable: "--font-wintertime",
  subsets: ["latin"],
  style: ["italic"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "AMOLÍ — Activewear premium para la mujer real",
    template: "%s · AMOLÍ",
  },
  description:
    "Ropa deportiva elegante y cómoda, hecha en Costa Rica. Del gym al brunch. Tallas XS a XL. Envíos a todo el país.",
  applicationName: "AMOLÍ",
  openGraph: {
    title: "AMOLÍ — Made to Empower. Move with Elegance.",
    description: "Activewear premium accesible para la mujer real. Hecho en Costa Rica.",
    type: "website",
    locale: "es_CR",
    images: ["/brand/hero.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#39000f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CR" className={`${montserrat.variable} ${display.variable}`}>
      <body className="min-h-dvh">
        <DataProvider>
          <CartProvider>{children}</CartProvider>
        </DataProvider>
      </body>
    </html>
  );
}
