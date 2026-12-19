"use client";
import type { ReactNode } from "react";
import { cx } from "./cx";

export type ShellItem = { id: string; label: string; icon: ReactNode; href?: string };

export type AppShellProps = {
  items: ShellItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** Image tramée / fond peint derrière le panneau (R2, R7). */
  backdrop?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Rail noir d'icônes seules + grand panneau arrondi (R2). */
export function AppShell({ items, activeId, onSelect, backdrop, children, className }: AppShellProps) {
  return (
    <div className={cx("relative flex min-h-screen gap-2 bg-(--k-bg) p-2", className)}>
      {backdrop && <div className="pointer-events-none absolute inset-0 overflow-hidden">{backdrop}</div>}
      <nav className="relative z-10 flex w-14 shrink-0 flex-col items-center gap-2 rounded-(--k-radius-card) bg-(--k-bg) py-4">
        {items.map((it) => {
          const active = it.id === activeId;
          const cls = cx(
            "flex size-10 items-center justify-center rounded-full text-lg transition",
            active ? "bg-(--k-surface3) text-(--k-text)" : "text-(--k-muted) hover:text-(--k-text)",
          );
          return it.href ? (
            <a key={it.id} href={it.href} title={it.label} aria-label={it.label} aria-current={active ? "page" : undefined} className={cls}>{it.icon}</a>
          ) : (
            <button key={it.id} type="button" title={it.label} aria-label={it.label} aria-pressed={active} onClick={() => onSelect?.(it.id)} className={cls}>{it.icon}</button>
          );
        })}
      </nav>
      <div className="relative z-10 min-w-0 flex-1 overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)/80 backdrop-blur-xl">{children}</div>
    </div>
  );
}

/** Trame de points pour évoquer l'image pixelisée (R2, R6), sans image. */
export function DitherBackdrop({ className }: { className?: string }) {
  return (
    <div
      className={cx("absolute inset-0 opacity-60", className)}
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, var(--k-border-strong) 1px, transparent 1.6px), radial-gradient(ellipse at 20% 80%, var(--k-accent-soft), transparent 60%), radial-gradient(ellipse at 85% 10%, var(--k-lyon-soft), transparent 55%)",
        backgroundSize: "6px 6px, 100% 100%, 100% 100%",
      }}
    />
  );
}
