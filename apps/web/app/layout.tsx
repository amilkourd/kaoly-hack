import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Doto, Geist_Mono, Urbanist } from "next/font/google";
import { themeVars } from "@kaoly/ui";
import "./globals.css";
import { LiveCall } from "./_components/LiveCall";

// Police unique de l'interface : Urbanist (géométrique ronde et fine des références), 300 à 500.
const urbanist = Urbanist({ subsets: ["latin"], variable: "--font-urbanist", weight: ["300", "400", "500"], display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
// Afficheur à points de la pastille « −8 °C » (R4).
const doto = Doto({ subsets: ["latin"], variable: "--font-doto", weight: ["700"], display: "swap" });

export const metadata: Metadata = {
  title: "Frost",
  description: "Frost brings refrigeration service teams in Paris and Lyon together. Every repair informs the next.",
};

export const viewport: Viewport = { themeColor: "#e6eff5" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`light ${urbanist.variable} ${geistMono.variable} ${doto.variable}`}
      style={themeVars as CSSProperties}
    >
      <body>
        {children}
        <LiveCall />
      </body>
    </html>
  );
}
