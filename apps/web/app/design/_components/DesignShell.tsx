"use client";
import { useState, type ReactNode } from "react";
import { AppShell, DitherBackdrop, RoleSwitcher } from "@kaoly/ui";
import { MockBanner } from "./MockBanner";

const ITEMS = [
  { id: "index", label: "Galerie", icon: "◐", href: "/design" },
  { id: "bureau", label: "Console Bureau", icon: "▤", href: "/design/bureau" },
  { id: "ceo", label: "Cockpit CEO", icon: "◔", href: "/design/ceo" },
  { id: "labo", label: "Labo IA", icon: "✺", href: "/design/labo" },
  { id: "terrain", label: "Terrain", icon: "◉", href: "/design/terrain" },
  { id: "call", label: "Appeler l'agent", icon: "☏", href: "/design/call" },
  { id: "composants", label: "Composants", icon: "◇", href: "/design/composants" },
];

const ROLES = [
  { id: "paris", label: "Bureau Paris" },
  { id: "lyon", label: "Bureau Lyon" },
  { id: "ceo", label: "CEO" },
  { id: "tech", label: "Technicien" },
];

export function DesignShell({ active, title, subtitle, refs, children, actions }: { active: string; title: string; subtitle?: string; refs: string; children: ReactNode; actions?: ReactNode }) {
  const [role, setRole] = useState(active === "ceo" ? "ceo" : active === "terrain" ? "tech" : "paris");
  return (
    <AppShell items={ITEMS} activeId={active} backdrop={<DitherBackdrop />}>
      <MockBanner refs={refs} />
      <header className="flex flex-wrap items-center gap-3 border-b border-(--k-border) px-5 py-3">
        <div>
          <div className="text-lg font-semibold">{title}</div>
          {subtitle && <div className="text-xs text-(--k-muted)">{subtitle}</div>}
        </div>
        <div className="ml-auto flex items-center gap-3">
          {actions}
          <RoleSwitcher roles={ROLES} value={role} onChange={setRole} />
        </div>
      </header>
      <div className="p-4">{children}</div>
    </AppShell>
  );
}
