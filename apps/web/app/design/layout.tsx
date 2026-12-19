import type { ReactNode } from "react";
import type { CSSProperties } from "react";
import { themeVars } from "@kaoly/ui";

export const metadata = { title: "Brévane 2.0 — Galerie design (maquettes)" };

export default function DesignLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="dark min-h-screen bg-(--k-bg) text-(--k-text) antialiased"
      data-theme="dark"
      style={{ ...(themeVars as CSSProperties), fontFamily: "var(--k-font-sans)" }}
    >
      {children}
    </div>
  );
}
