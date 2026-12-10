import type { NextConfig } from "next";

// Netlify branch deploys expose BRANCH; GitHub Actions exposes GITHUB_REF_NAME.
const branch = process.env.BRANCH || process.env.GITHUB_REF_NAME;
const preview = branch === "main" ? false : branch === "desarrollo" || process.env.NEXT_PUBLIC_AMOLI_PREVIEW === "true";
const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_AMOLI_PREVIEW: String(preview) },
  // Permite abrir el servidor de desarrollo desde el celular (misma red local).
  allowedDevOrigins: ["10.60.11.148", "192.168.1.9", "10.60.60.200"],
};

export default nextConfig;
