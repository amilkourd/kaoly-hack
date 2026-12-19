import type { ReactNode } from "react";

export const metadata = { title: "Frost — design gallery (mockups, sample data)" };

/** Le thème (variables --k-*, polices, fond glacier) vient du layout racine. */
export default function DesignLayout({ children }: { children: ReactNode }) {
  return children;
}
