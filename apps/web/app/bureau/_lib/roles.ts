// Demo roles: one click, no password (hackathon rule: no login wall).
// Office staff write on their own city and read the other one; the CEO writes everywhere.
export type DemoRole = "bureau_paris" | "bureau_lyon" | "ceo";

export const DEMO_ROLES: { id: DemoRole; label: string; hint: string }[] = [
  { id: "bureau_paris", label: "Paris office", hint: "Writes on Paris, reads Lyon" },
  { id: "bureau_lyon", label: "Lyon office", hint: "Writes on Lyon, reads Paris" },
  { id: "ceo", label: "CEO", hint: "Full access" },
];

const KEY = "frost.role";

export function isDemoRole(v: unknown): v is DemoRole {
  return v === "bureau_paris" || v === "bureau_lyon" || v === "ceo";
}

export function readStoredRole(): DemoRole | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(KEY);
  return isDemoRole(v) ? v : null;
}

export function storeRole(r: DemoRole) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, r);
}

export function canWrite(role: DemoRole, site: string): boolean {
  if (role === "ceo") return true;
  return (role === "bureau_paris" && site === "paris") || (role === "bureau_lyon" && site === "lyon");
}
