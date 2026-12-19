"use client";
import { SegmentedControl } from "./layout";

export type Role = { id: string; label: string; hint?: string };

export type RoleSwitcherProps = {
  roles: Role[];
  value: string;
  onChange: (id: string) => void;
  size?: "sm" | "md";
  className?: string;
};

/** Choix du rôle en 1 clic, sans mot de passe (pas de mur de connexion). Contrôle segmenté de R4. */
export function RoleSwitcher({ roles, value, onChange, size = "md", className }: RoleSwitcherProps) {
  return <SegmentedControl aria-label="Demo role" items={roles} value={value} onChange={onChange} size={size} className={className} />;
}
