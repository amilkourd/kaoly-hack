import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Doto, Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { themeVars } from "@kaoly/ui";
import "./globals.css";

// Titres : Bricolage Grotesque (fichier local, licence OFL à côté dans public/fonts/).
const bricolage = localFont({
  src: "../public/fonts/bricolagegrotesque.ttf",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});
// Texte et chiffres : Geist (grotesque neutre des références), chiffres tabulaires.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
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
      className={`light ${bricolage.variable} ${geist.variable} ${geistMono.variable} ${doto.variable}`}
      style={themeVars as CSSProperties}
    >
      <body>{children}</body>
    </html>
  );
}
