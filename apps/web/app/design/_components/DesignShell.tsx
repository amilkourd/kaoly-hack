"use client";
import type { ReactNode } from "react";
import { AppShell, IconCall, IconCockpit, IconComponents, IconConsole, IconField, IconGuide, IconLab, Page } from "@kaoly/ui";
import { MockBanner } from "./MockBanner";

const ITEMS = [
  { id: "bureau", label: "Office console (mockup)", icon: <IconConsole size={22} />, href: "/design/bureau" },
  { id: "ceo", label: "CEO cockpit (mockup)", icon: <IconCockpit size={22} />, href: "/design/ceo" },
  { id: "labo", label: "AI lab (mockup)", icon: <IconLab size={22} />, href: "/design/labo" },
  { id: "terrain", label: "Field camera (mockup)", icon: <IconField size={22} />, href: "/design/terrain" },
  { id: "call", label: "Call Kelvin (mockup)", icon: <IconCall size={22} />, href: "/design/call" },
];
const FOOTER = [
  { id: "composants", label: "Components vs references", icon: <IconComponents size={22} />, href: "/design/composants" },
  { id: "index", label: "Design gallery", icon: <IconGuide size={22} />, href: "/design" },
];

/** Coque des maquettes : AppShell (R8) + bandeau « Mockup — sample data ». `title` etc. restent pour les pages non encore refaites. */
export function DesignShell({ active, title, subtitle, refs, children, actions, banner = true }: { active: string; title?: string; subtitle?: string; refs?: string; children: ReactNode; actions?: ReactNode; /** false : la page place elle-même `MockBanner`. */ banner?: boolean }) {
  return (
    <AppShell items={ITEMS} footerItems={FOOTER} activeId={active} homeHref="/design">
      {banner && <div className="px-8 pt-6"><MockBanner refs={refs} /></div>}
      {title ? (
        <Page>
          <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div className="flex flex-col gap-1">
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="ml-auto flex items-center gap-3">{actions}</div>}
          </header>
          {children}
        </Page>
      ) : (
        children
      )}
    </AppShell>
  );
}
