"use client";
import { useEffect, useState } from "react";
import { FrostLogo, IconArrowRight, IconCall, IconCockpit, IconConsole, IconLab, PageHeader, RoleSwitcher, RowList } from "@kaoly/ui";
import type { ReactNode } from "react";
import { DEMO_ROLES, readStoredRole, storeRole, type DemoRole } from "../bureau/_lib/roles";

/**
 * Screens that are live on this deployment. A screen is listed only once its route exists
 * (no dead links). Add /labo, /ceo and /call here when they ship.
 */
const SCREENS: { href: string; label: string; detail: string; roles: DemoRole[]; withRole: boolean; icon: ReactNode }[] = [
  {
    href: "/bureau",
    label: "Open the office console",
    detail: "Validate requests from Kelvin in one click.",
    icon: <IconConsole size={20} />,
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: true,
  },
  {
    href: "/ceo",
    label: "Open the CEO cockpit",
    detail: "Paris vs Lyon and where the money goes.",
    icon: <IconCockpit size={20} />,
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: false,
  },
  {
    href: "/labo",
    label: "Open the Brain",
    detail: "Ask anything about Paris and Lyon.",
    icon: <IconLab size={20} />,
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: false,
  },
  {
    href: "/call",
    label: "Call Kelvin",
    detail: "Talk to the assistant from your browser.",
    icon: <IconCall size={20} />,
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: false,
  },
];

export function EntryChooser() {
  const [role, setRole] = useState<DemoRole>("bureau_paris");
  useEffect(() => {
    const r = readStoredRole();
    if (r) setRole(r);
  }, []);
  const pick = (id: string) => {
    const r = DEMO_ROLES.find((x) => x.id === id)?.id;
    if (!r) return;
    setRole(r);
    storeRole(r);
  };
  const screens = SCREENS.filter((s) => s.roles.includes(role));

  return (
    <>
      <FrostLogo size={34} />
      <PageHeader title="Demo access" subtitle="No password. Pick a role, then open a screen." actions={<RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pick} />} />
      <nav aria-label="Screens">
        <RowList>
          {screens.map((s) => (
            <a key={s.href} href={s.withRole ? `${s.href}?role=${role}` : s.href} className="flex items-center gap-4 px-5 py-4 outline-none hover:bg-(--k-text)/[0.03] focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-inset">
              <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-(--k-night) text-white">{s.icon}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[17px] font-medium text-(--k-text)">{s.label}</span>
                <span className="text-[15px] text-(--k-muted)">{s.detail}</span>
              </span>
              <IconArrowRight size={18} />
            </a>
          ))}
        </RowList>
      </nav>
    </>
  );
}
