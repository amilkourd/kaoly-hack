import type { Metadata } from "next";
import CallClient from "./CallClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Call Kelvin — Frost" };

export default function CallPage() {
  const configured = Boolean(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
  return <CallClient configured={configured} />;
}
