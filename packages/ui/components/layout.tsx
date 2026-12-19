"use client";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";

/* ───────── Surfaces ───────── */

export type PanelProps = {
  /** glass = verre clair sur l'image (R2) · paper = carte claire pleine (R4) · night = instrument sombre (R1/R3). */
  tone?: "glass" | "paper" | "night";
  /** Rayon : md 20 px (verre R2) · lg 32 px (instruments R1/R3) · xl 36 px (carte média R4). */
  radius?: "md" | "lg" | "xl";
  /** Marge intérieure : 22 px par défaut (R2). */
  padded?: boolean;
  as?: "div" | "section" | "article" | "aside";
  "aria-label"?: string;
  children: ReactNode;
  className?: string;
};

const TONE = {
  glass: "bg-(--k-glass) text-(--k-text) shadow-(--k-shadow)",
  paper: "bg-(--k-surface) text-(--k-text)",
  night: "bg-(--k-night) text-(--k-night-text) shadow-(--k-shadow-lift)",
};
const RADIUS = { md: "rounded-[24px]", lg: "rounded-[32px]", xl: "rounded-[36px]" };

/** Surface de base. Les pages n'écrivent aucun style de carte elles-mêmes. */
export function Panel({ tone = "glass", radius, padded = true, as: Tag = "div", children, className, ...rest }: PanelProps) {
  const r = radius ?? "lg";
  return (
    <Tag {...rest} data-tone={tone} className={cx(TONE[tone], RADIUS[r], padded && "p-7", "min-w-0", className)}>
      {children}
    </Tag>
  );
}

/** Panneau de verre clair posé sur l'image de marque (carte de R2, transposée en clair). */
export function GlassPanel(props: Omit<PanelProps, "tone">) {
  return <Panel {...props} tone="glass" />;
}

/* ───────── Mise en page ───────── */

/** Conteneur de page : marges et rythme vertical. */
export function Page({ children, className, width = "full" }: { children: ReactNode; className?: string; width?: "full" | "narrow" }) {
  return <div className={cx("mx-auto flex w-full flex-col gap-7 px-8 pt-8 pb-14", width === "narrow" && "max-w-3xl", className)}>{children}</div>;
}

export type PageHeaderProps = { title: string; subtitle?: ReactNode; /** Petite ligne d'état (ex. « Live · last update 14:02 »). */ status?: ReactNode; actions?: ReactNode; className?: string };

/** En-tête de page : titre en Bricolage Grotesque, sous-titre gris, actions à droite. */
export function PageHeader({ title, subtitle, status, actions, className }: PageHeaderProps) {
  return (
    <header className={cx("flex flex-wrap items-end gap-x-6 gap-y-3", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-[34px] leading-[1.05] font-semibold tracking-[-0.02em] text-(--k-text)">{title}</h1>
        {subtitle && <p className="text-[16px] text-(--k-muted)">{subtitle}</p>}
      </div>
      {status && <div className="pb-0.5 text-[15px] text-(--k-muted) tabular-nums" role="status">{status}</div>}
      {actions && <div className="ml-auto flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export type SectionHeaderProps = { title: string; /** Tuile d'icône sombre à gauche (R2). */ icon?: ReactNode; /** Texte gris après le titre. */ hint?: ReactNode; aside?: ReactNode; className?: string };

/** En-tête de section. Hauteur fixe (44 px) : un bouton ou une pastille à droite ne décale jamais le panneau du dessous. */
export function SectionHeader({ title, icon, hint, aside, className }: SectionHeaderProps) {
  return (
    <div className={cx("flex h-[44px] shrink-0 items-center gap-3", className)}>
      {icon && <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-(--k-night) text-white">{icon}</span>}
      <h2 className="text-[17px] leading-tight font-medium text-(--k-text)">{title}</h2>
      {hint && <span className="text-[15px] text-(--k-muted)">{hint}</span>}
      {aside && <div className="ml-auto flex items-center gap-2">{aside}</div>}
    </div>
  );
}

const GRID = {
  "1": "grid-cols-1",
  "2": "grid-cols-1 lg:grid-cols-2",
  "3": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
  "4": "grid-cols-2 xl:grid-cols-4",
  /** File · fiche · carte (Console Bureau). */
  console: "grid-cols-1 xl:grid-cols-[minmax(400px,1.1fr)_minmax(360px,1fr)_minmax(360px,1fr)]",
  /** Contenu + colonne latérale. */
  sidebar: "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px]",
};

/** Grille de page. Les enfants d'une même rangée ont la même hauteur (étirés). */
export function PageGrid({ columns = "3", children, className }: { columns?: keyof typeof GRID; children: ReactNode; className?: string }) {
  return <div className={cx("grid items-stretch gap-3", GRID[columns], className)}>{children}</div>;
}

/** Pile verticale. Dans une rangée de `PageGrid`, elle prend toute la hauteur et son dernier enfant (le panneau) la remplit : les bords bas s'alignent. */
export function Stack({ gap = "md", children, className }: { gap?: "sm" | "md" | "lg"; children: ReactNode; className?: string }) {
  return <div className={cx("flex h-full min-w-0 flex-col [&>*:last-child]:flex-1", gap === "sm" ? "gap-2" : gap === "lg" ? "gap-6" : "gap-3", className)}>{children}</div>;
}

/**
 * Pile de cartes (R8) : des cartes séparées de 12 px, pas un tableau à filets.
 * Dans une colonne de hauteur fixée, la pile défile à l'intérieur (les ombres ne sont pas rognées).
 */
export function RowList({ children, className, ...rest }: { children: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <div {...rest} role="list" className={cx("-mx-4 -mt-4 flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto px-4 pt-4 [scrollbar-width:none]", className)}>
      {children}
    </div>
  );
}

/** Pièce jointe (R8 : petite carte, titre en gras + précision grise + icône) : vidéo terrain, rapport. */
export function FileCard({ title, meta, icon, href, onOpen, className }: { title: string; meta?: string; icon?: ReactNode; href?: string; onOpen?: () => void; className?: string }) {
  const cls = cx("flex min-w-[200px] items-center gap-4 rounded-[18px] bg-(--k-surface) px-5 py-4 text-left text-(--k-text) outline-none", (href || onOpen) && "transition-colors hover:bg-(--k-surface2) focus-visible:ring-2 focus-visible:ring-(--k-text)/40", className);
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] leading-tight font-semibold">{title}</span>
        {meta && <span className="mt-1 block truncate text-[14px] leading-tight text-(--k-muted)">{meta}</span>}
      </span>
      {icon && <span className="shrink-0 text-(--k-text)">{icon}</span>}
    </>
  );
  return href ? <a href={href} className={cls}>{inner}</a> : onOpen ? <button type="button" onClick={onOpen} className={cls}>{inner}</button> : <div className={cls}>{inner}</div>;
}

/** Légende en capitales espacées (coins de R3). À utiliser avec parcimonie : un mot, pas une phrase. */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("text-[11px] leading-none font-medium tracking-[0.14em] uppercase", className)}>{children}</span>;
}

/** Message d'état sobre : vide, chargement, erreur. */
export function Notice({ tone = "muted", children, className }: { tone?: "muted" | "danger"; children: ReactNode; className?: string }) {
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={cx("text-[15px] leading-snug", tone === "danger" ? "text-(--k-danger)" : "text-(--k-muted)", className)}>
      {children}
    </p>
  );
}

/* ───────── Chiffre (R3) ───────── */

export type BigNumberProps = { label?: string; value: string; unit?: string; size?: "sm" | "md" | "lg"; className?: string };

/** Libellé gris + très gros chiffre + petite unité (R3 : « Turn right / 120 m »). */
export function BigNumber({ label, value, unit, size = "md", className }: BigNumberProps) {
  return (
    <div className={cx("flex flex-col", className)}>
      {label && <span className={cx("opacity-60", size === "sm" ? "text-[13px]" : "text-[17px] leading-tight")}>{label}</span>}
      <span className={cx("flex items-baseline gap-2", label && (size === "sm" ? "mt-1" : "mt-2.5"))}>
        <span className={cx("leading-[0.9] font-medium tracking-[-0.03em] tabular-nums", size === "lg" ? "text-[56px]" : size === "sm" ? "text-[30px]" : "text-[46px]")}>{value}</span>
        {unit && <span className={cx("font-medium", size === "sm" ? "text-[13px]" : "text-[17px]")}>{unit}</span>}
      </span>
    </div>
  );
}

/* ───────── Lien-bouton ───────── */

export type LinkButtonProps = {
  href: string;
  children: ReactNode;
  /** primary = pilule encre (segment actif de R4) · glass = pilule de verre (R4 « Map ») · quiet = texte seul. */
  variant?: "primary" | "glass" | "quiet";
  size?: "md" | "lg";
  icon?: ReactNode;
  /** Icône après le libellé (ex. flèche). */
  trailingIcon?: ReactNode;
  target?: string;
  rel?: string;
  className?: string;
};

const LINK = {
  primary: "bg-(--k-night) text-white hover:bg-(--k-night3)",
  glass: "border border-(--k-border) bg-(--k-glass) text-(--k-text) hover:bg-(--k-surface)",
  quiet: "text-(--k-text) hover:bg-(--k-border)",
};

/** Lien de navigation présenté comme un bouton pilule (accueil → écrans). C'est un vrai <a>. */
export function LinkButton({ href, children, variant = "primary", size = "md", icon, trailingIcon, target, rel, className }: LinkButtonProps) {
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/50",
        size === "lg" ? "h-[50px] px-6 text-[16px]" : "h-10 px-[18px] text-[14px]",
        LINK[variant],
        className,
      )}
    >
      {icon}
      {children}
      {trailingIcon}
    </a>
  );
}

/* ───────── Contrôle segmenté et onglets (R4) ───────── */

export type SegmentItem = { id: string; label: string; icon?: ReactNode; hint?: string };

export type SegmentedControlProps = {
  items: SegmentItem[];
  value: string;
  onChange: (id: string) => void;
  "aria-label": string;
  /** Icônes seules (libellé lu par les lecteurs d'écran), comme R4. */
  iconOnly?: boolean;
  size?: "sm" | "md";
  className?: string;
};

function useRoving(items: { id: string }[], value: string, onChange: (id: string) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const i = items.findIndex((x) => x.id === value);
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % items.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + items.length) % items.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = items.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onChange(items[n].id);
    ref.current?.querySelectorAll<HTMLButtonElement>("button")[n]?.focus();
  };
  return { ref, onKeyDown };
}

const TRACK = "inline-flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-(--k-text)/10 p-[3px]";
const seg = (active: boolean, size: "sm" | "md", iconOnly?: boolean) =>
  cx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/50",
    size === "sm" ? "h-[28px] text-[13px]" : "h-[34px] text-[14px]",
    iconOnly ? (size === "sm" ? "w-[52px]" : "w-[76px]") : size === "sm" ? "px-3.5" : "px-[18px]",
    active ? "bg-(--k-night) text-white" : "text-(--k-muted) hover:text-(--k-text)",
  );

/** Contrôle segmenté pilule ; le segment actif est noir (R4). Un seul choix, flèches du clavier. */
export function SegmentedControl({ items, value, onChange, iconOnly, size = "md", className, ...rest }: SegmentedControlProps) {
  const { ref, onKeyDown } = useRoving(items, value, onChange);
  return (
    <div ref={ref} role="radiogroup" aria-label={rest["aria-label"]} onKeyDown={onKeyDown} className={cx(TRACK, className)}>
      {items.map((it) => {
        const active = it.id === value;
        return (
          <button key={it.id} type="button" role="radio" aria-checked={active} aria-label={iconOnly ? it.label : undefined} title={it.hint} tabIndex={active ? 0 : -1} onClick={() => onChange(it.id)} className={seg(active, size, iconOnly)}>
            {it.icon}
            {!iconOnly && it.label}
          </button>
        );
      })}
    </div>
  );
}

export type TabItem = SegmentItem & { content: ReactNode };

export type TabsProps = { items: TabItem[]; value: string; onChange: (id: string) => void; "aria-label": string; size?: "sm" | "md"; className?: string };

/** Onglets : même pilule segmentée que R4, avec panneaux (rôles ARIA tablist / tab / tabpanel). */
export function Tabs({ items, value, onChange, size = "md", className, ...rest }: TabsProps) {
  const uid = useId();
  const { ref, onKeyDown } = useRoving(items, value, onChange);
  const cur = items.find((t) => t.id === value) ?? items[0];
  return (
    <div className={cx("flex min-w-0 flex-col gap-3", className)}>
      <div ref={ref} role="tablist" aria-label={rest["aria-label"]} onKeyDown={onKeyDown} className={cx(TRACK, "self-start")}>
        {items.map((it) => {
          const active = it.id === cur?.id;
          return (
            <button key={it.id} type="button" role="tab" id={`${uid}-t-${it.id}`} aria-selected={active} aria-controls={`${uid}-p-${it.id}`} tabIndex={active ? 0 : -1} title={it.hint} onClick={() => onChange(it.id)} className={seg(active, size)}>
              {it.icon}
              {it.label}
            </button>
          );
        })}
      </div>
      {cur && (
        <div role="tabpanel" id={`${uid}-p-${cur.id}`} aria-labelledby={`${uid}-t-${cur.id}`} className="min-w-0">
          {cur.content}
        </div>
      )}
    </div>
  );
}
