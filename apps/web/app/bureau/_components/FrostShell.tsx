"use client";
import type { ReactNode } from "react";
import { AppShell, IconCall, IconCockpit, IconConsole, IconLab, IconMap } from "@kaoly/ui";

export type FrostScreen = "bureau" | "ceo" | "labo" | "map";

const ITEMS = [
  { id: "bureau", label: "Office console", icon: <IconConsole size={22} />, href: "/bureau" },
  { id: "ceo", label: "CEO cockpit", icon: <IconCockpit size={22} />, href: "/ceo" },
  { id: "labo", label: "Brain", icon: <IconLab size={22} />, href: "/labo" },
  { id: "map", label: "Map", icon: <IconMap size={22} />, href: "/map" },
  { id: "call", label: "Call Kelvin", icon: <IconCall size={22} />, href: "/call" },
];

/** Shared shell for the real screens: black rail, plain panel (no backdrop). */
export function FrostShell({ active, children }: { active: FrostScreen; children: ReactNode }) {
  return (
    <AppShell items={ITEMS} activeId={active} homeHref="/" backdrop={null}>
      {children}
    </AppShell>
  );
}
