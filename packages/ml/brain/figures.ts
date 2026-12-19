/** Chiffres du cockpit CEO (vues SQL) renvoyés comme sources `figure`. Réservé au rôle CEO. */
import { getServiceSupabase } from "@kaoly/shared";
import type { BrainSource } from "./types";

const FIGURE_RE = /marg|rentab|profit|co[uû]t|cost|d[ée]lai|delay|factur|invoic|bill|utili[sz]ation|chiffre d|revenue|\bca\b|kpi|impay|unpaid|heure|hour|plus bas|lower|cher|expensive|performance/i;
export const isFigureQuestion = (q: string) => FIGURE_RE.test(q);
const MARGIN_RE = /marg|rentab|profit|co[uû]t horaire|hourly cost|\bca\b|chiffre d.affaires|revenue/i;
export const isMarginQuestion = (q: string) => MARGIN_RE.test(q);

const fmt = (v: unknown) =>
  typeof v === "number" ? (Math.abs(v) < 1 && v !== 0 ? `${(v * 100).toFixed(1)} %` : v.toLocaleString("fr-FR", { maximumFractionDigits: 2 })) : String(v);

function line(rows: Record<string, unknown>[], cols: string[], key = "site") {
  return rows
    .map((r) => `${r[key]} : ` + cols.filter((c) => r[c] != null).map((c) => `${c} = ${fmt(r[c])}`).join(", "))
    .join(" | ");
}

const VIEWS: { view: string; cols: string[]; filter?: (r: Record<string, unknown>) => boolean }[] = [
  { view: "v_marge_site", cols: ["taux_marge_directe", "marge_directe", "ca_sav_ht", "heures_terrain", "nb_techniciens", "cout_mo", "cout_pieces", "ca_sav_par_heure_terrain", "cout_horaire_complet", "nb_non_facturees", "impaye_ht"] },
  { view: "v_cout_techniciens_site", cols: ["cout_horaire_complet", "cout_horaire_paye_moyen", "heures_terrain", "nb_techniciens", "cout_techniciens_fenetre"] },
  { view: "v_delais", cols: ["delai_facturation_median_j", "delai_facturation_moyen_j", "part_non_facturee", "part_facturee_apres_6_semaines", "delai_intervention_median_j", "nb_interventions"], filter: (r) => r.type == null },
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
  // Utilisation des techniciens : agrégée par site
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: u } = await (sb as any).from("v_utilisation_techniciens").select("site, taux_utilisation, heures_terrain, heures_capacite, initiales_ambigues");
  if (u?.length) {
    const by = new Map<string, { n: number; h: number; cap: number; amb: number }>();
    for (const r of u as Record<string, unknown>[]) {
      const s = String(r.site);
      const a = by.get(s) ?? { n: 0, h: 0, cap: 0, amb: 0 };
      a.n++; a.h += Number(r.heures_terrain ?? 0); a.cap += Number(r.heures_capacite ?? 0); a.amb += r.initiales_ambigues ? 1 : 0;
      by.set(s, a);
    }
    const rows = [...by.entries()].map(([site, a]) => ({ site, techniciens: a.n, taux_utilisation_moyen: a.cap ? a.h / a.cap : null, techniciens_initiales_ambigues: a.amb }));
    out.push({ id: "figure:v_utilisation_techniciens", type: "figure", title: "v_utilisation_techniciens", date: null, site: null, snippet: line(rows, ["techniciens", "taux_utilisation_moyen", "techniciens_initiales_ambigues"]), href: "/ceo" });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: k } = await (sb as any).from("v_kpi_ceo").select("*");
  if (k?.length) {
    const r = k[0] as Record<string, unknown>;
    const cols = ["ca_total_ht", "ca_sav_ht", "marge_directe", "impaye_ht", "nb_non_facturees", "non_facture_lyon_estime"];
    out.push({ id: "figure:v_kpi_ceo", type: "figure", title: "v_kpi_ceo", date: null, site: null, snippet: cols.filter((c) => r[c] != null).map((c) => `${c} = ${fmt(r[c])}`).join(", "), href: "/ceo" });
  }
  return out;
}
