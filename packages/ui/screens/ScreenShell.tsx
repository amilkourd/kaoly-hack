"use client";
/**
 * ScreenShell — la coque commune des écrans Frost : le cadre translucide et le rail (Console, Cockpit, Brain, Map, Call).
 *
 * Aucune donnée, aucun appel réseau. Tout est piloté par des props :
 *  - `active`       écran courant (rond noir dans le rail) ;
 *  - `hrefs`        lien de chaque entrée ; une entrée sans lien (et sans `onNavigate`) n'est PAS affichée (pas de bouton mort) ;
 *  - `onNavigate`   navigation côté client, à la place des liens ;
 *  - `user`         personne connectée : avatar illustré en bas du rail (ou sa photo si `src`) ;
 *  - `roles`, `role`, `onRoleChange`  sélecteur de rôle discret : un menu natif ouvert par l'avatar ;
 *  - `note`         mention au-dessus du cadre (les maquettes y écrivent « Mockup — sample data »).
 */
import type { ReactNode } from "react";
import { IconBrain, IconCall, IconCockpit, IconInbox, IconMap } from "../icons";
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
  { id: "console", label: "Console", icon: <IconInbox size={23} /> },
  { id: "cockpit", label: "Cockpit", icon: <IconCockpit size={23} /> },
  { id: "brain", label: "Brain", icon: <IconBrain size={23} /> },
  { id: "map", label: "Map", icon: <IconMap size={23} /> },
  { id: "call", label: "Call Kelvin", icon: <IconCall size={23} /> },
];

export function ScreenShell({ active, hrefs, onNavigate, homeHref, user, roles, role, onRoleChange, footerItems, note, children }: ScreenShellProps) {
  const items: ShellItem[] = NAV.filter((n) => hrefs?.[n.id] || onNavigate).map((n) => ({ ...n, href: hrefs?.[n.id] }));
  const current = roles?.find((r) => r.id === role);
  const account = user ? (
    <span className="relative flex size-[62px] items-center justify-center rounded-full bg-(--k-glass) shadow-(--k-shadow)" title={current ? `${user.name} · ${current.label}` : user.name}>
      <Avatar seed={user.id} name={user.name} src={user.src} size={52} />
      {roles && roles.length > 1 && onRoleChange && (
        <select aria-label="Role" value={role} onChange={(e) => onRoleChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer rounded-full opacity-0">
          {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      )}
    </span>
  ) : undefined;
  return (
    <AppShell items={items} activeId={active} onSelect={(id) => onNavigate?.(id as ScreenId)} footerItems={footerItems} account={account} homeHref={homeHref} note={note}>
      {children}
    </AppShell>
  );
}

/** État vide dessiné : une icône dans une pastille teintée et trois mots. Pas de phrase d'excuse. */
export function EmptyState({ icon, label, tone = "blue", className }: { icon: ReactNode; label: string; tone?: "blue" | "peach" | "green"; className?: string }) {
  const tones = { blue: "bg-(--k-blue-soft) text-(--k-blue-ink)", peach: "bg-(--k-peach) text-(--k-peach-ink)", green: "bg-(--k-green-soft) text-(--k-green-ink)" };
  return (
    <div className={`flex h-full min-h-[180px] flex-col items-center justify-center gap-4 text-center ${className ?? ""}`}>
      <span className={`flex size-[72px] items-center justify-center rounded-full ${tones[tone]}`}>{icon}</span>
      <span className="font-display text-[19px] leading-none font-semibold text-(--k-text)">{label}</span>
    </div>
  );
}
