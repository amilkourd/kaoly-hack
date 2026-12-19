"use client";
import { cx } from "./cx";

export type Role = { id: string; label: string; hint?: string };

export type RoleSwitcherProps = {
  roles: Role[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

/** Choix du rôle en 1 clic, sans mot de passe (pas de mur de connexion). */
export function RoleSwitcher({ roles, value, onChange, className }: RoleSwitcherProps) {
  return (
    <div role="radiogroup" aria-label="Rôle" className={cx("inline-flex rounded-lg border border-(--k-border) bg-(--k-surface) p-0.5", className)}>
      {roles.map((r) => (
        <button
          key={r.id}
          type="button"
          role="radio"
          aria-checked={value === r.id}
          title={r.hint}
          onClick={() => onChange(r.id)}
          className={cx(
            "rounded-md px-3 py-1 text-xs font-medium transition",
            value === r.id ? "bg-(--k-surface3) text-(--k-text)" : "text-(--k-muted) hover:text-(--k-text)",
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
