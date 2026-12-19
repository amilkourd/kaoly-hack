"use client";
import type { ReactNode } from "react";
import { FrostLogo } from "./FrostLogo";
import { cx } from "./cx";

export type ShellItem = { id: string; label: string; icon: ReactNode; href?: string };

export type AppShellProps = {
  items: ShellItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** Élément posé derrière le contenu. Par défaut : rien. */
  backdrop?: ReactNode;
  /** Entrées du bas du rail (R8 : un rond au-dessus de l'avatar). */
  footerItems?: ShellItem[];
  /** Rond en bas du rail (avatar / rôle courant). */
  account?: ReactNode;
  /** Lien du logo en haut du rail. */
  homeHref?: string;
  children: ReactNode;
  className?: string;
};

const ROUND = "flex size-[60px] shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";

function RailItem({ it, active, onSelect }: { it: ShellItem; active: boolean; onSelect?: (id: string) => void }) {
  const cls = cx(ROUND, active ? "bg-(--k-rail) text-white" : "bg-(--k-glass) text-(--k-text) shadow-(--k-shadow) hover:bg-(--k-surface)");
  return it.href ? (
    <a href={it.href} title={it.label} aria-label={it.label} aria-current={active ? "page" : undefined} className={cls}>{it.icon}</a>
  ) : (
    <button type="button" title={it.label} aria-label={it.label} aria-pressed={active} onClick={() => onSelect?.(it.id)} className={cls}>{it.icon}</button>
  );
}

/**
 * Coque d'après R8 : un grand cadre très arrondi (40 px), presque blanc, posé sur un fond très pâle ;
 * à gauche une colonne de boutons RONDS BLANCS flottants (l'actif = rond noir, icône blanche),
 * le logo en haut dans un rond blanc, les entrées secondaires et le compte en bas.
 */
export function AppShell({ items, activeId, onSelect, backdrop, footerItems, account, homeHref = "/", children, className }: AppShellProps) {
  return (
    <div className={cx("h-dvh p-2.5 text-(--k-text)", className)} style={{ background: "var(--k-backdrop)" }}>
      <div className="flex h-full overflow-hidden rounded-[40px] bg-(--k-frame)">
        <nav aria-label="Main" className="flex w-[108px] shrink-0 flex-col items-center gap-3 py-6">
          <a href={homeHref} aria-label="Frost — home" className={cx(ROUND, "bg-(--k-glass) text-(--k-text) shadow-(--k-shadow)")}>
            <FrostLogo variant="symbol" size={26} />
          </a>
          <span className="flex-1" />
          {items.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
          <span className="flex-1" />
          {footerItems?.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
          {account && <div className="flex size-[60px] items-center justify-center">{account}</div>}
        </nav>
        <div className="relative min-w-0 flex-1">
          {backdrop}
          <div className="relative h-full overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Ancien fond décoratif : ne rend plus rien. Export gardé pour compatibilité. */
export function DitherBackdrop(_props: { className?: string }) {
  return null;
}
