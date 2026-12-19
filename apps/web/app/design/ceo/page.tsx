"use client";
import { DenseTable, KpiTile, MoneyFlow, StatCounters } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { Zone } from "../_components/Zone";
import { FAKE_AGENT_LOG, FAKE_CEO_KPIS, FAKE_MONEY, FAKE_TECH_TABLE } from "../_fixtures/fake-data";

export default function CeoMock() {
  return (
    <DesignShell active="ceo" title="Cockpit CEO" subtitle="Paris et Lyon comme une seule entreprise" refs="R3 KPI, R5 Sankey, R2 coque, R6 compteurs">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {(["paris", "lyon"] as const).map((s) => (
          <Zone key={s} name={s === "paris" ? "Paris" : "Lyon"} note="KpiTile — R3">
            <div className="grid grid-cols-3 gap-3">
              {FAKE_CEO_KPIS[s].map((k) => (
                <KpiTile key={k.label} {...k} />
              ))}
            </div>
          </Zone>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1fr_340px]">
        <Zone name="Où part l'argent" note="MoneyFlow — R5 · site → type de panne → facturé / impayé (vue du backend)">
          <MoneyFlow columns={FAKE_MONEY.columns} links={FAKE_MONEY.links} formatValue={(v) => `${v} (unités factices)`} height={340} />
        </Zone>
        <div className="flex flex-col gap-3">
          <Zone name="Heures d'admin libérées" note="R6">
            <StatCounters items={[{ label: "heures cette semaine", value: "XX" }, { label: "validations", value: 31 }, { label: "appels pris", value: 14 }]} />
          </Zone>
          <Zone name="Journal des agents" note="agent_actions en direct">
            <ul className="flex flex-col gap-2 text-xs">
              {FAKE_AGENT_LOG.map((l, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-(--k-faint)">{l.at}</span>
                  <span className="size-1.5 shrink-0 translate-y-1.5 rounded-full bg-(--k-accent)" />
                  <span><b className="text-(--k-text)">{l.agent}</b> <span className="text-(--k-muted)">{l.action}</span></span>
                </li>
              ))}
            </ul>
          </Zone>
        </div>
      </div>
      <Zone name="Techniciens" note="DenseTable — filtré par le ruban cliqué" className="mt-3">
        <DenseTable
          rows={FAKE_TECH_TABLE}
          rowKey={(r) => r.id}
          columns={[
            { key: "tech", header: "Technicien", value: (r) => r.tech },
            { key: "site", header: "Ville", value: (r) => r.site },
            { key: "n", header: "Interventions", value: (r) => r.interventions, align: "right" },
            { key: "m", header: "Marge (factice)", value: (r) => r.margin, align: "right", render: (r) => `${r.margin.toLocaleString("fr-FR")} €` },
            { key: "a", header: "Admin h/sem", value: (r) => r.admin, align: "right" },
          ]}
        />
      </Zone>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Zone name="État vide"><p className="text-sm text-(--k-muted)">« Vue de flux en préparation » — pas de faux Sankey.</p></Zone>
        <Zone name="État d'erreur"><p className="text-sm text-(--k-danger)">Tuile « Requête en échec » avec son nom, aucun chiffre affiché.</p></Zone>
      </div>
    </DesignShell>
  );
}
