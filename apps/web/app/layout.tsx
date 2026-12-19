import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Frost",
  description: "Frost réunit les équipes de dépannage frigorifique de Paris et de Lyon. Chaque réparation éclaire la suivante.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
