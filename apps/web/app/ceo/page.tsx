import type { Metadata } from "next";
import { CeoCockpit } from "./CeoCockpit";

export const metadata: Metadata = { title: "CEO cockpit · Frost" };

export default function CeoPage() {
  return <CeoCockpit />;
}
