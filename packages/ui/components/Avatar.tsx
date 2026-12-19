import { cx } from "./cx";

export type AvatarProps = {
  /** Identifiant stable (technicien, client) : le même `seed` donne toujours le même portrait. */
  seed: string;
  /** Nom lu par les lecteurs d'écran et affiché en info-bulle. */
  name?: string;
  /** Diamètre en px. */
  size?: number;
  /** Photo réelle, si elle existe. Sinon : portrait illustré. */
  src?: string | null;
  className?: string;
};

const BG = ["#dbeaf5", "#fde6d8", "#e3f3d9", "#f6ecd2", "#e9eaee"];
const SKIN = ["#f7d9c4", "#f0c4a2", "#dba781", "#b9805a", "#8a5a3c"];
const HAIR = ["#1f1b1a", "#3d2a1f", "#6a4528", "#a56b3a", "#d6ae6e", "#9a9a9e", "#b4552f"];
const SHIRT = ["#1c1d1f", "#44515a", "#7b8890", "#f7f7f5"];
const STYLES = ["crop", "part", "fringe", "bun", "long", "bob", "curly", "bald"] as const;

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CROP = "M21.6 26C21 18.5 25.5 13.6 32 13.6C38.5 13.6 43 18.5 42.4 26C40.8 22 38 20.2 32 20.2C26 20.2 23.2 22 21.6 26Z";
const PART = "M21.4 27C20.4 18 25.6 13.2 32.6 13.2C39.4 13.2 43.6 18 42.6 27C41.8 23.4 40.4 21.4 38.6 20.2C34.6 22.6 27.4 23 21.4 27Z";
const FRINGE = "M21.6 27.5C21 18.5 25.5 13.4 32 13.4C38.5 13.4 43 18.5 42.4 27.5L41.6 23.2C38.4 23.9 25.6 23.9 22.4 23.2Z";
const LONG_BACK = "M19.6 29C19 18 24.4 12.4 32 12.4C39.6 12.4 45 18 44.4 29L45.2 45C45.2 47 43.4 48 41.6 48L22.4 48C20.6 48 18.8 47 18.8 45Z";
const BOB_BACK = "M19.8 28C19.2 17.6 24.6 12.4 32 12.4C39.4 12.4 44.8 17.6 44.2 28L44.6 35.5C44.6 37.6 43 38.6 41.4 38.6L22.6 38.6C21 38.6 19.4 37.6 19.4 35.5Z";
const BEARD = "M22.4 28.5C22.6 36.5 27 40.2 32 40.2C37 40.2 41.4 36.5 41.6 28.5C40.4 32.4 37 33.8 32 33.8C27 33.8 23.6 32.4 22.4 28.5Z";
const CURLS: [number, number, number][] = [[23, 19, 5.6], [28, 14.6, 5.6], [36, 14.6, 5.6], [41, 19, 5.6], [32, 13.2, 5.6], [21.6, 24.6, 4.2], [42.4, 24.6, 4.2]];

/**
 * Avatar rond. Sans `src`, un portrait ILLUSTRÉ, plat et sans visage, dessiné en SVG à partir de `seed`
 * (fond pastel, peau, cheveux, coiffure, tenue tirés d'un petit jeu de variantes) : aucune requête réseau,
 * aucun service, aucune photo fabriquée. Les salariés du cas sont fictifs : ce sont des illustrations.
 */
export function Avatar({ seed, name, size = 46, src, className }: AvatarProps) {
  const box = cx("block shrink-0 overflow-hidden rounded-full", className);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name ?? ""} title={name} width={size} height={size} className={cx(box, "object-cover")} style={{ width: size, height: size }} />;
  }
  const r = rng(seed || name || "frost");
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const bg = pick(BG);
  const skin = pick(SKIN);
  const hair = pick(HAIR);
  const shirt = pick(SHIRT);
  const style = pick(STYLES);
  const beard = r() < 0.22 && (style === "crop" || style === "part" || style === "bald");
  const glasses = r() < 0.2;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={name ?? "Avatar"} className={box} style={{ width: size, height: size }}>
      {name && <title>{name}</title>}
      <rect width="64" height="64" fill={bg} />
      <g transform="translate(32 38) scale(1.2) translate(-32 -34)">
      {style === "long" && <path d={LONG_BACK} fill={hair} />}
      {style === "bob" && <path d={BOB_BACK} fill={hair} />}
      {style === "curly" && CURLS.map(([x, y, rad], i) => <circle key={i} cx={x} cy={y} r={rad} fill={hair} />)}
      {style === "bun" && <circle cx="32" cy="11.4" r="4.3" fill={hair} />}
      <path d="M8 66C8 51 19 45 32 45C45 45 56 51 56 66Z" fill={shirt} />
      <path d="M27.4 33H36.6V44.6C36.6 47.2 34.6 48.6 32 48.6C29.4 48.6 27.4 47.2 27.4 44.6Z" fill={skin} />
      <ellipse cx="32" cy="38.6" rx="4.9" ry="2.3" fill="#000" opacity="0.1" />
      <circle cx="22.3" cy="27.4" r="2" fill={skin} />
      <circle cx="41.7" cy="27.4" r="2" fill={skin} />
      <ellipse cx="32" cy="26.5" rx="10" ry="11.5" fill={skin} />
      {beard && <path d={BEARD} fill={hair} />}
      {(style === "crop" || style === "bun" || style === "curly") && <path d={CROP} fill={hair} />}
      {(style === "part" || style === "long") && <path d={PART} fill={hair} />}
      {(style === "fringe" || style === "bob") && <path d={FRINGE} fill={hair} />}
      {glasses && (
        <g fill="none" stroke="#1c1d1f" strokeWidth="1.1">
          <circle cx="27.8" cy="27.4" r="3.1" />
          <circle cx="36.2" cy="27.4" r="3.1" />
          <path d="M30.9 27.4H33.1" />
        </g>
      )}
      </g>
    </svg>
  );
}

/** Deux lettres sur une pastille teintée : pour un CLIENT (une entreprise n'a pas de visage). */
export function InitialsDisc({ name, size = 46, tone = "grey", src, className }: { name: string; size?: number; tone?: "grey" | "blue" | "peach" | "green"; src?: string | null; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} width={size} height={size} className={cx("block shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  const tones = { grey: "bg-(--k-surface2) text-(--k-text)", blue: "bg-(--k-blue-soft) text-(--k-blue-ink)", peach: "bg-(--k-peach) text-(--k-peach-ink)", green: "bg-(--k-green-soft) text-(--k-green-ink)" };
  return (
    <span aria-hidden className={cx("flex shrink-0 items-center justify-center rounded-full font-semibold", tones[tone], className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}>
      {letters}
    </span>
  );
}
