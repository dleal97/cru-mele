import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Melé · Asistente del CD Córdoba Rugby Unión",
  description:
    "Asistente con IA que responde dudas sobre el club. Proyecto final de AI Expert con datos ficticios.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
