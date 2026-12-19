import { FrostLogo, GlassPanel, IconArrowRight, LinkButton, Page, PageGrid, PageHeader } from "@kaoly/ui";
import { MockBanner } from "./_components/MockBanner";

const MOCKS = [
  { href: "/design/composants", name: "Components next to their references", solves: "The shell and the six key components, each beside the cropped zone of its reference.", refs: "R1, R2, R3, R4, R6", state: "Step 1 — redesigned" },
  { href: "/design/bureau", name: "Office console", solves: "One queue for Paris and Lyon, validate in one click, route, conversation, planning.", refs: "R1, R2, R3, R4, R6", state: "Step 1 — redesigned" },
  { href: "/design/ceo", name: "CEO cockpit", solves: "Paris next to Lyon, where the money goes, what the agents did.", refs: "R3, R5", state: "Step 2 — light theme only, not rebuilt yet" },
  { href: "/design/labo", name: "AI lab", solves: "The data loop made visible: the network trains, accuracy moves.", refs: "R5, R3, R6", state: "Step 2 — light theme only, not rebuilt yet" },
  { href: "/design/terrain", name: "Field camera", solves: "Film, context added on its own, dictate the confirmed fault, send.", refs: "R4, R6, R7", state: "Step 2 — light theme only, not rebuilt yet" },
  { href: "/design/call", name: "Call Kelvin", solves: "One button, the live transcript, Kelvin's actions as they happen.", refs: "R7, R6", state: "Step 2 — light theme only, not rebuilt yet" },
];

export default function DesignIndex() {
  return (
    <div className="min-h-dvh">
      <MockBanner />
      <Page width="narrow" className="max-w-5xl!">
        <FrostLogo size={30} className="text-white" />
        <PageHeader title="Design gallery" subtitle="Mockups for review. Direction and decisions: design/DESIGN_NOTES.md." />
        <PageGrid columns="2">
          {MOCKS.map((m) => (
            <GlassPanel key={m.href} className="flex flex-col gap-3">
              <div className="font-display text-[22px] leading-tight font-medium">{m.name}</div>
              <p className="text-(--k-muted)">{m.solves}</p>
              <p className="text-[13px] text-(--k-muted)">References: {m.refs} · {m.state}</p>
              <LinkButton href={m.href} className="mt-1 self-start" trailingIcon={<IconArrowRight size={18} />}>Open</LinkButton>
            </GlassPanel>
          ))}
        </PageGrid>
      </Page>
    </div>
  );
}
