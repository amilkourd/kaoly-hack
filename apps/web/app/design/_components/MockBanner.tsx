/** Mention obligatoire sur toute page /design : ce sont des maquettes, les données sont factices. Une seule par écran. */
export function MockBanner({ refs, compact, className }: { refs?: string; /** Petite pastille posée au-dessus du cadre. */ compact?: boolean; className?: string }) {
  return (
    <div
      role="note"
      title={refs ? `References: ${refs}` : "Nothing here comes from the Brévane files."}
      className={`inline-flex shrink-0 items-center rounded-full bg-(--k-night) leading-none font-medium whitespace-nowrap text-white ${compact ? "h-[24px] px-3 text-[12px]" : "h-[44px] px-5 text-[15px]"} ${className ?? ""}`}
    >
      Mockup — sample data
    </div>
  );
}
