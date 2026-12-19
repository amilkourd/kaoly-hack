import { describe, expect, it } from "vitest";
import { toDatasetItem } from "./store";

describe("dataset_items → DatasetItem", () => {
  it("anonymise le symptôme, garde la vraie panne, part en train (test fixe intact)", () => {
    const it0 = toDatasetItem({
      id: "abc", source_type: "rapport", site: "lyon", label: "FROID-03",
      entree: "M. Dupont au 06 12 34 56 78 : la vitrine givre", created_at: "2026-12-19T13:30:00Z",
    });
    expect(it0.symptom).not.toContain("Dupont");
    expect(it0.symptom).not.toContain("06 12 34 56 78");
    expect(it0.symptom).toContain("vitrine givre");
    expect(it0).toMatchObject({ id: "DI-abc", label: "FROID-03", split: "train", agency: "lyon", season: "hiver", sourceType: "rapport" });
  });
});
