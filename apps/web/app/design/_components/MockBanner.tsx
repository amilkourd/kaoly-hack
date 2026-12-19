/** Bandeau obligatoire sur toute page /design : ce sont des maquettes, les données sont factices. */
export function MockBanner({ refs }: { refs?: string }) {
  return (
    <div role="note" className="sticky top-0 z-50 flex flex-wrap items-center gap-x-4 gap-y-1 bg-(--k-night) px-6 py-2.5 text-[13px] leading-tight text-white">
      <strong className="font-semibold tracking-[0.02em]">Mockup — sample data</strong>
      <span className="text-white/65">Maquette — données factices. No name or figure on this page comes from the Brévane data.</span>
      {refs && <span className="ml-auto text-white/45">References: {refs}</span>}
    </div>
  );
}
