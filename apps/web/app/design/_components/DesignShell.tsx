"use client";
import type { ReactNode } from "react";
import { IconComponents, IconField, IconGuide, Page, ScreenShell, type ScreenId } from "@kaoly/ui";
import { FAKE_USER } from "../_fixtures/fake-data";
import { MockBanner } from "./MockBanner";

const HREFS: Partial<Record<ScreenId, string>> = { console: "/design/bureau", cockpit: "/design/ceo", brain: "/design/labo", call: "/design/call" };
const FOOTER = [
  { id: "terrain", label: "Field camera (mockup)", icon: <IconField size={22} />, href: "/design/terrain" },
  { id: "composants", label: "Components vs references", icon: <IconComponents size={22} />, href: "/design/composants" },
  { id: "index", label: "Design gallery", icon: <IconGuide size={22} />, href: "/design" },
];
const ACTIVE: Record<string, ScreenId> = { bureau: "console", ceo: "cockpit", labo: "brain", map: "map", call: "call" };

/**
 * Coque des maquettes : `ScreenShell` (rail des concepts) + la mention « Mockup — sample data » au-dessus du cadre.
 * `title` etc. restent pour les pages non encore refaites.
 */
export function DesignShell({ active, title, subtitle, refs, children, actions }: { active: string; title?: string; subtitle?: string; refs?: string; children: ReactNode; actions?: ReactNode; /** Ancienne prop, sans effet : la mention est toujours au-dessus du cadre. */ banner?: boolean }) {
  return (
    <ScreenShell active={ACTIVE[active] ?? (active as ScreenId)} hrefs={HREFS} homeHref="/design" user={FAKE_USER} footerItems={FOOTER} note={<MockBanner refs={refs} compact />}>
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
    </ScreenShell>
  );
}
