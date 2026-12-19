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
  /** Entrées du bas du rail (un rond au-dessus de l'avatar). */
  footerItems?: ShellItem[];
  /** Rond en bas du rail (avatar de l'utilisateur). */
  account?: ReactNode;
  /** Lien du logo en haut du rail. */
  homeHref?: string;
  /** Mention discrète posée au-dessus du cadre, sur le fond (ex. « Mockup — sample data »). */
  note?: ReactNode;
  children: ReactNode;
  className?: string;
};

const ROUND = "flex size-[58px] shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";

function RailItem({ it, active, onSelect }: { it: ShellItem; active: boolean; onSelect?: (id: string) => void }) {
  const cls = cx(ROUND, active ? "bg-(--k-rail) text-white" : "bg-(--k-glass) text-(--k-text) shadow-(--k-shadow) hover:bg-(--k-surface)");
  return it.href ? (
    <a href={it.href} title={it.label} aria-label={it.label} aria-current={active ? "page" : undefined} className={cls}>{it.icon}</a>
  ) : (
    <button type="button" title={it.label} aria-label={it.label} aria-pressed={active} onClick={() => onSelect?.(it.id)} className={cls}>{it.icon}</button>
  );
}

/**
 * Coque des concepts (d'après R8) : un fond en dégradé très pâle bleu ciel → pêche ; dessus, un grand cadre très arrondi,
 * blanc translucide ; à gauche le rail : le logo dans un rond blanc (avec « Frost »), puis les ronds blancs groupés juste
 * en dessous (l'actif = rond noir, icône blanche), et l'avatar de l'utilisateur tout en bas.
 */
export function AppShell({ items, activeId, onSelect, backdrop, footerItems, account, homeHref = "/", note, children, className }: AppShellProps) {
  return (
    <div className={cx("flex h-dvh flex-col p-[clamp(10px,2.4vw,44px)] text-(--k-text)", className)}>
      {note && <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[clamp(10px,2.4vw,44px)] min-h-[26px] items-center justify-center text-[13px] leading-none text-(--k-muted) [&>*]:pointer-events-auto">{note}</div>}
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[44px] border border-(--k-frame-edge) bg-(--k-frame) shadow-(--k-shadow-frame)">
        <nav aria-label="Main" className="flex w-[112px] shrink-0 flex-col items-center gap-3.5 py-5">
          <a href={homeHref} aria-label="Frost — home" className="mb-9 flex size-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-full bg-(--k-glass) text-(--k-text) shadow-(--k-shadow) outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2">
            <FrostLogo variant="symbol" size={22} />
            <span className="font-display text-[13px] leading-none font-semibold tracking-[-0.01em]">Frost</span>
          </a>
          {items.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
          <span className="flex-1" />
          {footerItems?.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
          {account && <div className="flex size-[64px] items-center justify-center">{account}</div>}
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
