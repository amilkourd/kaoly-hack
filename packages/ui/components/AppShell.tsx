"use client";
import type { ReactNode } from "react";
import { FrostLogo } from "./FrostLogo";
import { GLASS_CARD, GLASS_FRAME } from "./glass";
import { cx } from "./cx";

export type ShellItem = { id: string; label: string; icon: ReactNode; href?: string };
export type ShellTab = { id: string; label: string; href?: string };

export type AppShellProps = {
  items: ShellItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** Élément posé derrière le contenu. Par défaut : rien. */
  backdrop?: ReactNode;
  /** L'icône isolée en bas du rail. */
  footerItems?: ShellItem[];
  /** Rond à droite de l'en-tête (avatar de l'utilisateur). */
  account?: ReactNode;
  /** Lien du logo en haut du rail. */
  homeHref?: string;
  /** Mention discrète posée au-dessus du cadre, sur le fond (ex. « Mockup — sample data »). */
  note?: ReactNode;
  /** Onglets en texte de l'en-tête : un vrai filtre (bureaux, sites). Un seul onglet = le titre de l'écran. */
  tabs?: ShellTab[];
  activeTab?: string;
  onTab?: (id: string) => void;
  /** Boutons ronds à droite de l'en-tête, avant l'avatar. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

const ITEM = "flex size-[50px] shrink-0 items-center justify-center rounded-[18px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#111]/40";

function RailItem({ it, active, onSelect }: { it: ShellItem; active: boolean; onSelect?: (id: string) => void }) {
  const cls = cx(ITEM, active ? "bg-[#111] text-white" : "text-[rgba(17,17,17,0.7)] hover:bg-[rgba(17,17,17,0.06)]");
  return it.href ? (
    <a href={it.href} title={it.label} aria-label={it.label} aria-current={active ? "page" : undefined} className={cls}>{it.icon}</a>
  ) : (
    <button type="button" title={it.label} aria-label={it.label} aria-pressed={active} onClick={() => onSelect?.(it.id)} className={cls}>{it.icon}</button>
  );
}

/**
 * Coque copiée sur `dashboard_verre-sombre-widgets.png`, en verre CLAIR : une fenêtre de verre centrée (≈ 80 % de la
 * largeur, 72 % de la hauteur, rayon 36), le fond visible largement autour ; à gauche UNE colonne de verre de 76 px
 * (logo seul, icônes au trait de 22 px sans rond, l'actif dans un carré arrondi noir, une icône isolée en bas) ;
 * en haut un en-tête sans fond : onglets en texte à gauche, boutons ronds et avatar à droite.
 */
export function AppShell({ items, activeId, onSelect, backdrop, footerItems, account, homeHref = "/", note, tabs, activeTab, onTab, actions, children, className }: AppShellProps) {
  return (
    <div className={cx("flex h-dvh items-center justify-center p-2 text-[#111] lg:p-6", className)}>
      {note && <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[44px] items-center justify-center text-[13px] leading-none [&>*]:pointer-events-auto">{note}</div>}
      <div className={cx(GLASS_FRAME, "flex size-full gap-5 p-[18px] lg:h-[max(82vh,600px)] lg:max-h-full lg:w-[min(86vw,1480px)] lg:min-w-[980px] lg:max-w-full")}>
        <nav aria-label="Main" className={cx(GLASS_CARD, "flex w-[76px] shrink-0 flex-col items-center gap-2 overflow-y-auto rounded-[28px]! p-3! [scrollbar-width:none]")}>
          <a href={homeHref} aria-label="Frost — home" className={cx(ITEM, "mb-3 text-[#111]")}>
            <FrostLogo variant="symbol" size={26} />
          </a>
          {items.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
          <span className="flex-1" />
          {footerItems?.map((it) => <RailItem key={it.id} it={it} active={it.id === activeId} onSelect={onSelect} />)}
        </nav>
        <div className="relative flex min-w-0 flex-1 flex-col">
          {backdrop}
          <header className="flex h-[60px] shrink-0 items-center gap-8 pr-1 pb-2 pl-1">
            <div className="flex min-w-0 flex-1 items-center gap-8 overflow-x-auto [scrollbar-width:none]">
              {tabs?.map((t) => {
                const on = t.id === activeTab || tabs.length === 1;
                const cls = cx("shrink-0 text-[22px] leading-none font-medium whitespace-nowrap outline-none transition-colors focus-visible:underline", on ? "text-[#111]" : "text-[rgba(17,17,17,0.45)] hover:text-[rgba(17,17,17,0.75)]");
                if (tabs.length === 1) return <h1 key={t.id} className={cx(cls, "text-[22px]!")}>{t.label}</h1>;
                return t.href ? (
                  <a key={t.id} href={t.href} aria-current={on ? "page" : undefined} className={cls}>{t.label}</a>
                ) : (
                  <button key={t.id} type="button" aria-pressed={on} onClick={() => onTab?.(t.id)} className={cls}>{t.label}</button>
                );
              })}
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              {actions}
              {account}
            </div>
          </header>
          <div className="relative min-h-0 flex-1 max-lg:overflow-y-auto"><div className="lg:absolute lg:inset-0 lg:overflow-y-auto [scrollbar-width:none]">{children}</div></div>
        </div>
      </div>
    </div>
  );
}

/** Ancien fond décoratif : ne rend plus rien. Export gardé pour compatibilité. */
export function DitherBackdrop(_props: { className?: string }) {
  return null;
}
