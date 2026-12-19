import { Suspense } from "react";
import type { Metadata } from "next";
import { BureauConsole } from "./BureauConsole";

export const metadata: Metadata = { title: "Office console · Frost" };

export default function BureauPage() {
  return (
    <Suspense fallback={<p className="p-4">Loading…</p>}>
      <BureauConsole />
    </Suspense>
  );
}
