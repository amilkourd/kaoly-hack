import { describe, expect, it } from "vitest";
import { splitCollected, toDatasetItem, type CollectedRow } from "./store";

const row = (o: Partial<CollectedRow>): CollectedRow => ({
  id: "x", source_type: "rapport", site: "paris", entree: null, label: "FROID-03", features: {}, created_at: "2026-12-19T13:30:00Z", ...o,
});

describe("dataset_items → DatasetItem", () => {
  it("anonymise le symptôme, reprend le contexte de write_report, part en train", () => {
    const it0 = toDatasetItem(row({
      id: "abc", site: "lyon", entree: "M. Dupont au 06 12 34 56 78 : la vitrine givre",
      features: { equipement_type: "Vitrine réfrigérée", equipement_age_ans: 7, historique_interventions: 3, saison: "winter" },
    }));
    expect(it0.symptom).not.toContain("Dupont");
    expect(it0.symptom).not.toContain("06 12 34 56 78");
    expect(it0.symptom).toContain("vitrine givre");
    expect(it0).toMatchObject({
      id: "DI-abc", label: "FROID-03", split: "train", agency: "lyon", season: "hiver",
      equipmentType: "vitrine_refrigeree", equipmentAgeYears: 7, priorHistory: 3,
    });
  });

  it("sépare comptage et entraînement : les lignes sans symptôme sont comptées, jamais entraînées ni complétées", () => {
    const rows = [
      row({ id: "a", entree: "la vitrine givre", created_at: "2026-12-19T10:00:00Z" }),
      row({ id: "b", entree: null, features: { symptome_disponible: false }, created_at: "2026-12-19T11:00:00Z" }),
      row({ id: "c", entree: "  ", created_at: "2026-12-18T11:00:00Z" }),
    ];
    const s = splitCollected(rows, new Date("2026-12-19T15:00:00Z"));
    expect(s.items.map((i) => i.id)).toEqual(["DI-a"]);
    expect(s.counts).toEqual({ total: 3, today: 2, withSymptom: 1, contextOnly: 2, since: "2026-12-19T10:00:00Z" });
  });
});
