"use client";
import type { ReactNode } from "react";
import { FrostLogo } from "./FrostLogo";
import { GlacierBackdrop } from "./GlacierBackdrop";
import { cx } from "./cx";

export type ShellItem = { id: string; label: string; icon: ReactNode; href?: string };

export type AppShellProps = {
  items: ShellItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** Fond du panneau. Par défaut : le glacier de marque. `null` = aucun fond. */
  backdrop?: ReactNode;
  /** Entrées du bas du rail (R2 : deux icônes au-dessus de l'avatar). */
  footerItems?: ShellItem[];
  /** Rond en bas du rail (avatar / rôle courant). */
  account?: ReactNode;
  /** Lien du logo en haut du rail. */
  homeHref?: string;
  children: ReactNode;
  className?: string;
};

function RailItem({ it, active, onSelect }: { it: ShellItem; active: boolean; onSelect?: (id: string) => void }) {
  const cls = cx(
    "flex size-[42px] items-center justify-center rounded-full text-white outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/70",
    active ? "bg-white/[0.17]" : "hover:bg-white/10",
  );
  return it.href ? (
    <a href={it.href} title={it.label} aria-label={it.label} aria-current={active ? "page" : undefined} className={cls}>{it.icon}</a>
  ) : (
    <button type="button" title={it.label} aria-label={it.label} aria-pressed={active} onClick={() => onSelect?.(it.id)} className={cls}>{it.icon}</button>
  );
}

/**
 * Coque d'après R2 : cadre noir, rail de 62 px d'icônes blanches au trait fin (l'active dans un rond gris foncé),
 * panneau arrondi (20 px) ouvert sur l'image de marque, où se posent les panneaux de verre.
 */
export function AppShell({ items, activeId, onSelect, backdrop, footerItems, account, homeHref = "/", children, className }: AppShellProps) {
  return (
    <div className={cx("flex h-dvh bg-(--k-rail) py-1.5 pr-1.5", className)}>
      <nav aria-label="Main" className="flex w-[62px] shrink-0 flex-col items-center gap-[11px] pt-[14px] pb-[12px]">
        <a href={homeHref} aria-label="Frost — home" className="flex size-[42px] items-center justify-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-white/70">
          <FrostLogo variant="symbol" size={26} />
        </a>
        {items.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
        <span className="flex-1" />
        {footerItems?.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
        {account && <div className="flex size-[42px] items-center justify-center">{account}</div>}
      </nav>
      <div className="relative min-w-0 flex-1 overflow-hidden rounded-[20px] bg-(--k-sky) text-(--k-text)">
        {backdrop === undefined ? <GlacierBackdrop /> : backdrop}
        <div className="relative h-full overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/** Ancien nom du fond (trame de points) : rend désormais le glacier de marque. */
export function DitherBackdrop({ className }: { className?: string }) {
  return <GlacierBackdrop className={className} />;
}
