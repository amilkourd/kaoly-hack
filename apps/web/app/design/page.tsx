import { FrostLogo, GlassPanel, IconArrowRight, Page, PageHeader } from "@kaoly/ui";
import { MockBanner } from "./_components/MockBanner";

/** `pending` : écran pas encore refait d'après ses références (étape 2). */
const MOCKS = [
  { href: "/design/composants", name: "Components" },
  { href: "/design/bureau", name: "Office console" },
  { href: "/design/ceo", name: "Cockpit" },
  { href: "/design/labo", name: "Brain" },
  { href: "/design/terrain", name: "Field camera", pending: true },
  { href: "/design/call", name: "Call Kelvin", pending: true },
];

export default function DesignIndex() {
  return (
    <div className="min-h-dvh">
      <Page width="narrow" className="max-w-2xl!">
        <div className="flex items-center justify-between"><FrostLogo size={30} /><MockBanner /></div>
        <PageHeader title="Design gallery" />
        <GlassPanel padded={false} className="overflow-hidden">
          {MOCKS.map((m, i) => (
            <a
              key={m.href}
              href={m.href}
              className={`flex h-[72px] items-center gap-4 px-7 outline-none transition-colors hover:bg-(--k-surface) focus-visible:bg-(--k-surface) ${i ? "border-t border-(--k-border)" : ""}`}
            >
              <span className="font-display text-[20px] leading-none font-medium">{m.name}</span>
              {m.pending && <span className="text-[15px] text-(--k-muted)">Not redesigned yet</span>}
              <IconArrowRight size={20} className="ml-auto text-(--k-muted)" />
            </a>
          ))}
        </GlassPanel>
      </Page>
    </div>
  );
}
