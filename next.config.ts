import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir el servidor de desarrollo desde el celular (misma red local).
  allowedDevOrigins: ["10.60.11.148", "192.168.1.9", "10.60.60.200"],
};

export default nextConfig;
