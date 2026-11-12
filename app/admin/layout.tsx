import type { Metadata, Viewport } from "next";
import { AdminShell } from "./AdminShell";

export const metadata: Metadata = {
  title: { absolute: "Panel AMOLÍ" },
  manifest: "/admin.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "AMOLÍ Admin", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#39000f" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
