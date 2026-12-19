export function MockBanner({ refs }: { refs?: string }) {
  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--k-warning)/40 bg-(--k-warning-soft) px-4 py-1.5 text-xs text-(--k-warning) backdrop-blur">
      <b className="uppercase tracking-wide">Maquette — données factices</b>
      <span className="text-(--k-text)/70">Aucun chiffre ni nom affiché ici ne provient des données Brévane.</span>
      {refs && <span className="ml-auto text-(--k-muted)">Inspiré de : {refs}</span>}
    </div>
  );
}
