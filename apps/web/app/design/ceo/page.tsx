"use client";
import { useState } from "react";
import { AskBar, KpiTile, MoneyFlow, Page, PageGrid, PageHeader, type AskStatus } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { MockBanner } from "../_components/MockBanner";
import { FAKE_ASK, fakeAsk, FAKE_CEO_TILES, FAKE_MONEY } from "../_fixtures/fake-data";

/** Cockpit : une question au Cerveau, quatre chiffres Paris / Lyon, où va l'argent. */
export default function CeoMock() {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<AskStatus>("idle");
  const [asked, setAsked] = useState("");

  return (
    <DesignShell active="ceo" banner={false}>
      <Page>
        <PageHeader title="Cockpit" actions={<MockBanner />} />
        <AskBar
          value={question}
          onChange={(v) => { setQuestion(v); if (!v) setStatus("idle"); }}
          onSubmit={(q) => { setAsked(q); setStatus(fakeAsk(q) ? "answered" : "unknown"); }}
          status={status}
          answer={fakeAsk(asked)?.answer}
          sources={fakeAsk(asked)?.sources}
          suggestions={FAKE_ASK.suggestions}
          coverage={FAKE_ASK.coverage}
        />
        <PageGrid columns="4">
          {FAKE_CEO_TILES.map((k) => <KpiTile key={k.label} {...k} higherIsBetter />)}
        </PageGrid>
        <MoneyFlow columns={FAKE_MONEY.columns} links={FAKE_MONEY.links} alerts={FAKE_MONEY.alerts} totalLabel="Invoiced" formatValue={(v) => `€${Math.round(v)}k`} height={380} />
      </Page>
    </DesignShell>
  );
}
