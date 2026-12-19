import { FrostLogo, GlassPanel, IconArrowRight, Page, PageHeader } from "@kaoly/ui";
import { MockBanner } from "./_components/MockBanner";

/** `pending` : écran pas encore refait d'après ses références (étape 2). */
const MOCKS = [
  { href: "/design/composants", name: "Components" },
  { href: "/design/bureau", name: "Office console" },
  { href: "/design/ceo", name: "CEO cockpit", pending: true },
  { href: "/design/labo", name: "AI lab", pending: true },
  { href: "/design/terrain", name: "Field camera", pending: true },
  { href: "/design/call", name: "Call Kelvin", pending: true },
];

export default function DesignIndex() {
  return (
    <div className="min-h-dvh">
      <MockBanner />
      <Page width="narrow" className="max-w-2xl!">
        <FrostLogo size={30} className="text-white" />
        <PageHeader title="Design gallery" />
        <GlassPanel padded={false} className="overflow-hidden">
          {MOCKS.map((m, i) => (
            <a
              key={m.href}
              href={m.href}
              className={`flex h-[72px] items-center gap-4 px-7 outline-none transition-colors hover:bg-white/40 focus-visible:bg-white/50 ${i ? "border-t border-(--k-border)" : ""}`}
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
