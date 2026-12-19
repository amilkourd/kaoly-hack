"use client";
/**
 * ScreenShell — la coque commune des écrans Frost : le cadre translucide et le rail (Console, Cockpit, Brain, Map, Call).
 *
 * Aucune donnée, aucun appel réseau. Tout est piloté par des props :
 *  - `active`       écran courant (rond noir dans le rail) ;
 *  - `hrefs`        lien de chaque entrée ; une entrée sans lien (et sans `onNavigate`) n'est PAS affichée (pas de bouton mort) ;
 *  - `onNavigate`   navigation côté client, à la place des liens ;
 *  - `user`         personne connectée : avatar illustré à droite de l'en-tête (ou sa photo si `src`) ;
 *  - `roles`, `role`, `onRoleChange`  les onglets en texte de l'en-tête (un vrai filtre : les bureaux) ;
 *  - `note`         mention au-dessus du cadre (les maquettes y écrivent « Mockup — sample data »).
 */
import type { ReactNode } from "react";
import { IconCall, IconCockpit, IconHome, IconMap, IconSearch } from "../icons";
import { AppShell, type ShellItem } from "../components/AppShell";
import { Avatar } from "../components/Avatar";

export type ScreenId = "console" | "cockpit" | "brain" | "map" | "call";

export type ScreenShellProps = {
  active: ScreenId;
  hrefs?: Partial<Record<ScreenId, string>>;
  onNavigate?: (id: ScreenId) => void;
  homeHref?: string;
  user?: { id: string; name: string; src?: string | null } | null;
  roles?: { id: string; label: string }[];
  role?: string;
  onRoleChange?: (id: string) => void;
  /** Entrées supplémentaires en bas du rail. */
  footerItems?: ShellItem[];
  note?: ReactNode;
  children: ReactNode;
};

const NAV: { id: ScreenId; label: string; icon: ReactNode }[] = [
  { id: "console", label: "Console", icon: <IconHome size={22} /> },
  { id: "cockpit", label: "Cockpit", icon: <IconCockpit size={22} /> },
  { id: "brain", label: "Brain", icon: <IconSearch size={22} /> },
  { id: "map", label: "Map", icon: <IconMap size={22} /> },
  { id: "call", label: "Call Kelvin", icon: <IconCall size={22} /> },
];

export function ScreenShell({ active, hrefs, onNavigate, homeHref, user, roles, role, onRoleChange, footerItems, note, children }: ScreenShellProps) {
  const all: ShellItem[] = NAV.filter((n) => hrefs?.[n.id] || onNavigate).map((n) => ({ ...n, href: hrefs?.[n.id] }));
  // Référence : les entrées groupées en haut, UNE icône isolée en bas (ici le téléphone).
  const items = all.filter((i) => i.id !== "call");
  const foot = [...all.filter((i) => i.id === "call"), ...(footerItems ?? [])];
  // Les onglets de l'en-tête sont un vrai filtre : les bureaux (rôles). Sans rôles : le titre de l'écran seul.
  const switchable = !!roles && roles.length > 1 && !!onRoleChange;
  const tabs = switchable ? roles! : [{ id: active, label: NAV.find((n) => n.id === active)?.label ?? "" }];
  const account = user ? <Avatar seed={user.id} name={user.name} src={user.src} size={40} className="border border-white/80" /> : undefined;
  return (
    <AppShell items={items} activeId={active} onSelect={(id) => onNavigate?.(id as ScreenId)} footerItems={foot} account={account} homeHref={homeHref} note={note} tabs={tabs} activeTab={switchable ? role : active} onTab={switchable ? onRoleChange : undefined}>
      {children}
    </AppShell>
  );
}

/** État vide dessiné : UNE icône dans une pastille teintée, aucun texte (`label` n'est lu que par les lecteurs d'écran). */
export function EmptyState({ icon, label, tone = "blue", className }: { icon: ReactNode; label: string; tone?: "blue" | "peach" | "green"; className?: string }) {
  const tones = { blue: "bg-(--k-blue-soft) text-(--k-blue-ink)", peach: "bg-(--k-peach) text-(--k-peach-ink)", green: "bg-(--k-green-soft) text-(--k-green-ink)" };
  return (
    <div role="img" aria-label={label} title={label} className={`flex h-full min-h-[160px] items-center justify-center ${className ?? ""}`}>
      <span className={`flex size-[72px] items-center justify-center rounded-full ${tones[tone]}`}>{icon}</span>
    </div>
  );
}
