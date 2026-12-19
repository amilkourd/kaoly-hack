/** Mention obligatoire sur toute page /design : ce sont des maquettes, les données sont factices. Une seule par écran. */
export function MockBanner({ refs, className }: { refs?: string; className?: string }) {
  return (
    <div role="note" title={refs ? `References: ${refs}` : "Nothing here comes from the Brévane files."} className={`inline-flex h-[44px] shrink-0 items-center rounded-full bg-(--k-night) px-5 text-[15px] leading-none font-medium whitespace-nowrap text-white ${className ?? ""}`}>
      Mockup — sample data
    </div>
  );
}
