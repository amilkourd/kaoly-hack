/** Chiffres du cockpit CEO (vues SQL) renvoyés comme sources `figure`. Réservé au rôle CEO. */
import { getServiceSupabase } from "@kaoly/shared";
import type { BrainSource } from "./types";

const FIGURE_RE = /marg|rentab|profit|co[uû]t|cost|d[ée]lai|delay|factur|invoic|bill|utili[sz]ation|chiffre d|revenue|\bca\b|kpi|impay|unpaid|heure|hour|plus bas|lower|cher|expensive|performance/i;
export const isFigureQuestion = (q: string) => FIGURE_RE.test(q);
const MARGIN_RE = /marg|rentab|profit|co[uû]t horaire|hourly cost|\bca\b|chiffre d.affaires|revenue/i;
export const isMarginQuestion = (q: string) => MARGIN_RE.test(q);

const fmt = (v: unknown) =>
  typeof v === "number" ? (Math.abs(v) < 1 && v !== 0 ? `${(v * 100).toFixed(1)} %` : String(Math.round(v * 100) / 100)) : String(v);

function line(rows: Record<string, unknown>[], cols: string[], key = "site") {
  return rows
    .map((r) => `${r[key]} : ` + cols.filter((c) => r[c] != null).map((c) => `${c} = ${fmt(r[c])}`).join(", "))
    .join(" | ");
}

/**
 * Seules les colonnes ALIGNÉES sur docs/CLAIMS.md sont citées (même vue, même filtre que le cockpit et CLAIMS).
 * v_cout_techniciens_site (heures ≠ CLAIMS §3) et v_kpi_ceo (définitions ≠ CLAIMS) ne sont pas cités.
 */
const VIEWS: { view: string; cols: string[]; filter?: (r: Record<string, unknown>) => boolean }[] = [
  // CLAIMS §3 et §5
  { view: "v_marge_site", cols: ["taux_marge_directe", "marge_directe", "ca_sav_ht", "cout_horaire_complet", "cout_horaire_paye_moyen", "ca_sav_par_heure_terrain", "heures_terrain", "nb_techniciens", "cout_mo", "cout_pieces", "nb_non_facturees"] },
  // CLAIMS §1 et §5 : ligne tous types (type null), par site
  { view: "v_delais", cols: ["delai_facturation_median_j", "delai_facturation_moyen_j", "delai_facturation_p90_j", "part_non_facturee"], filter: (r) => r.type == null && r.site != null },
];

export async function loadFigures(): Promise<BrainSource[]> {
  const sb = getServiceSupabase();
  const out: BrainSource[] = [];
  for (const v of VIEWS) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (sb as any).from(v.view).select("*");
    if (error || !data?.length) continue;
    const rows = (data as Record<string, unknown>[]).filter(v.filter ?? (() => true));
    out.push({ id: `figure:${v.view}`, type: "figure", title: v.view, date: null, site: null, snippet: line(rows, v.cols), href: "/ceo" });
  }
  // CLAIMS §4 : mêmes exclusions que CLAIMS (initiales ambiguës, jours travaillés > 0), agrégé par site
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: u } = await (sb as any).from("v_utilisation_techniciens").select("site, jours_travailles, nb_interventions, heures_terrain, heures_capacite, initiales_ambigues");
  if (u?.length) {
    const by = new Map<string, { n: number; h: number; cap: number; jt: number; ni: number }>();
    for (const r of u as Record<string, unknown>[]) {
      if (r.initiales_ambigues || !(Number(r.jours_travailles) > 0)) continue;
      const s = String(r.site);
      const a = by.get(s) ?? { n: 0, h: 0, cap: 0, jt: 0, ni: 0 };
      a.n++; a.h += Number(r.heures_terrain ?? 0); a.cap += Number(r.heures_capacite ?? 0); a.jt += Number(r.jours_travailles ?? 0); a.ni += Number(r.nb_interventions ?? 0);
      by.set(s, a);
    }
    const rows = [...by.entries()].sort().map(([site, a]) => ({
      site, techniciens_hors_initiales_ambigues: a.n,
      taux_utilisation: a.cap ? Math.round((a.h / a.cap) * 1000) / 1000 : null,
      interventions_par_jour: a.jt ? Math.round((a.ni / a.jt) * 100) / 100 : null,
    }));
    out.push({ id: "figure:v_utilisation_techniciens", type: "figure", title: "v_utilisation_techniciens", date: null, site: null, snippet: line(rows, ["techniciens_hors_initiales_ambigues", "taux_utilisation", "interventions_par_jour"]), href: "/ceo" });
  }
  return out;
}
