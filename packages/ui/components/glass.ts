/**
 * Recettes du verre clair, mesurées sur `design/references/dashboard_verre-sombre-widgets.png` (cadre 962×646 sur 1200×900,
 * rail 74, écart 12, marge intérieure 18, rayon 22) et transposées en clair à l'échelle ×1,25 : trois couches qui
 * s'éclaircissent d'un cran (cadre → carte → tuile), liseré blanc 1 px, dégradé vertical dans chaque carte.
 */
export const GLASS_FRAME = "rounded-[36px] border border-white/65 bg-white/[0.26] shadow-[0_30px_80px_-24px_rgba(53,102,143,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-[28px] backdrop-saturate-[1.6]";
export const GLASS_CARD = "min-w-0 rounded-[26px] border border-white/75 bg-linear-to-b from-white/[0.6] to-white/[0.34] p-5 text-[#111] shadow-[0_10px_30px_-14px_rgba(40,70,100,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]";
export const GLASS_TILE = "min-w-0 rounded-[18px] border border-white/60 bg-white/[0.46] p-3.5";
export const GLASS_ROUND = "flex size-[38px] shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/[0.55] text-[#111] outline-none transition-colors hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#111]/40";
export const CARD_TITLE = "text-[16px]! leading-none font-medium text-[#111]";
export const CARD_LABEL = "text-[12px] leading-none text-[rgba(17,17,17,0.6)]";
export const BIG_FIGURE = "text-[36px] leading-none font-normal tracking-[-0.01em] tabular-nums text-[#111]";
