"use client";
import { useEffect, useState } from "react";
import { RoleSwitcher } from "@kaoly/ui";
import { DEMO_ROLES, readStoredRole, storeRole, type DemoRole } from "../bureau/_lib/roles";

/**
 * Screens that are live on this deployment. A screen is listed only once its route exists
 * (no dead links). Add /labo, /ceo and /call here when they ship.
 */
const SCREENS: { href: string; label: string; detail: string; roles: DemoRole[]; withRole: boolean }[] = [
  {
    href: "/bureau",
    label: "Open the office console",
    detail: "Paris + Lyon queue, live. Validate a request in one click.",
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: true,
  },
  {
    href: "/ceo",
    label: "Open the CEO cockpit",
    detail: "Paris vs Lyon, where the money goes, admin hours freed, agent log.",
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: false,
  },
  {
    href: "/labo",
    label: "Open the AI lab",
    detail: "Retrain the diagnostic model in your browser and watch its accuracy by version.",
    roles: ["bureau_paris", "bureau_lyon", "ceo"],
    withRole: false,
  },
  {
    href: "/call",
    label: "Call Kelvin",
    detail: "Talk to Frost's AI assistant from your browser. The request lands in the office console.",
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
      <header className="flex flex-col gap-2">
        <h1>Frost</h1>
        <p>Demo access, no password. Pick a role, then open a screen.</p>
      </header>
      <RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pick} />
      <nav aria-label="Screens" className="flex flex-col gap-4">
        {screens.map((s) => (
          <a key={s.href} href={s.withRole ? `${s.href}?role=${role}` : s.href} className="flex flex-col gap-1 underline-offset-4 hover:underline">
            <span>{s.label}</span>
            <span>{s.detail}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
