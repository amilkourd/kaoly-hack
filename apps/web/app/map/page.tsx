import type { Metadata } from "next";
import { Suspense } from "react";
import { MapClient } from "./MapClient";

export const metadata: Metadata = { title: "Map · Frost" };

export default function MapPage() {
  return (
    <Suspense>
      <MapClient />
    </Suspense>
  );
}
