import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // El indicador de desarrollo tapa el campo de texto en móvil.
  devIndicators: false,
};

export default nextConfig;
