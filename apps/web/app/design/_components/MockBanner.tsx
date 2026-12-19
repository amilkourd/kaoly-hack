/** Bandeau obligatoire sur toute page /design : ce sont des maquettes, les données sont factices. Une seule mention par écran. */
export function MockBanner({ refs }: { refs?: string }) {
  return (
    <div role="note" title={refs ? `References: ${refs}` : undefined} className="sticky top-0 z-50 flex items-center gap-3 bg-(--k-night) px-8 py-3 text-[14px] leading-tight text-white">
      <strong className="font-semibold">Mockup — sample data</strong>
      <span className="text-white/60">Nothing here comes from the Brévane files.</span>
    </div>
  );
}
