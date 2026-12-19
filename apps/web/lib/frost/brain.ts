"use client";
/**
 * Brain data layer: ask the Brain (POST /api/ask), the diagnostic model in service, a real retrain
 * in the browser (trainFull from @kaoly/ml, epochs read from its events), the index coverage.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Dataset, TrainingEvent } from "@kaoly/ml";
import { fetchLaboDataset, fetchRuns, saveModelRun } from "@kaoly/ml/client";
import { db } from "../../app/bureau/_lib/supabase";

export { useAsk, useBrainCoverage, type AskContext } from "../../app/bureau/_components/AskBrain";

type Run = { id: string; accuracy: number; n_train: number | null; n_test: number | null; metrics: { baselineAccuracy?: number } | null; created_at: string };

export type ModelVersion = { id: string; version: number; accuracy: number; trainSize: number | null; testSize: number | null; createdAt: string; serving: boolean };

export type Training =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "training"; epoch: number; totalEpochs: number; testAccuracy: number | null }
  | { phase: "saving" }
  | { phase: "saved"; accuracy: number; serving: boolean }
  | { phase: "error"; message: string; epoch: number | null };

const EPOCHS = 20;
/** Shadow mode thresholds (docs/EVALS.md). */
export const SHADOW = { minTotal: 100, minPerTask: 30, threshold: 0.9 };

export function useDiagnosticModel() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [servingId, setServingId] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [training, setTraining] = useState<Training>({ phase: "idle" });

  const loadRuns = useCallback(async () => {
    try {
      const j = (await fetchRuns()) as { runs?: Run[] };
      setRuns([...(j.runs ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)));
      const sv = await fetch("/api/predict", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      setServingId(sv && typeof sv.servingRunId === "string" ? sv.servingRunId : null);
    } catch {
      setError("Could not load the training history.");
    }
  }, []);
  const loadDataset = useCallback(async () => {
    try {
      setDataset(await fetchLaboDataset());
    } catch {
      setError("Could not load the training dataset.");
    }
  }, []);

  useEffect(() => {
    void loadRuns();
    void loadDataset();
    const ch = db()
      .channel("brain-model")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "model_runs" }, () => void loadRuns())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dataset_items" }, (p) => {
        if (!(p.new as { est_test?: boolean }).est_test) void loadDataset();
      })
      .subscribe();
    return () => {
      void db().removeChannel(ch);
    };
  }, [loadRuns, loadDataset]);

  const versions: ModelVersion[] | null = useMemo(
    () => runs?.map((r, k) => ({ id: r.id, version: k + 1, accuracy: r.accuracy, trainSize: r.n_train, testSize: r.n_test, createdAt: r.created_at, serving: r.id === servingId })) ?? null,
    [runs, servingId],
  );
  /** The run answering Kelvin and the console; if none is stored, the latest saved run with serving=false. */
  const current = versions ? versions.find((v) => v.serving) ?? versions[versions.length - 1] ?? null : undefined;

  const busy = training.phase === "loading" || training.phase === "training" || training.phase === "saving";

  /** Trains the real network in the browser on the case history (test rows excluded), then saves the run; the server checks it on the fixed test set. */
  const retrain = async () => {
    let lastEpoch: number | null = null;
    try {
      setTraining({ phase: "loading" });
      const raw = await fetchLaboDataset();
      const tests = await db().from("dataset_items").select("id").eq("est_test", true);
      if (tests.error) throw new Error(`could not read test markers (code ${tests.error.code ?? "?"})`);
      const testIds = new Set((tests.data ?? []).map((r) => `DI-${r.id}`));
      const ds = { ...raw, items: raw.items.filter((i) => !(i.collectedAt && testIds.has(i.id))) };
      setDataset(ds);
      const { trainFull } = await import("@kaoly/ml/train");
      setTraining({ phase: "training", epoch: 0, totalEpochs: EPOCHS, testAccuracy: null });
      const res = await trainFull(ds, {
        epochs: EPOCHS,
        onEvent: async (e: TrainingEvent) => {
          lastEpoch = e.epoch;
          setTraining({ phase: "training", epoch: e.epoch, totalEpochs: e.totalEpochs, testAccuracy: e.valAccuracy ?? null });
          await new Promise<void>((r) => requestAnimationFrame(() => r()));
        },
      });
      setTraining({ phase: "saving" });
      const saved = await saveModelRun(res.model);
      setTraining({ phase: "saved", accuracy: saved.run.accuracy, serving: saved.served });
      await loadRuns();
    } catch (e) {
      setTraining({ phase: "error", message: e instanceof Error ? e.message : String(e), epoch: lastEpoch });
    }
  };

  const hist = dataset?.items.filter((i) => !i.collectedAt) ?? null;
  return {
    loading: versions === null,
    error,
    /** The big figure: accuracy on unseen jobs (fixed test set). undefined while loading, null if no run. */
    current,
    versions,
    training,
    /** null while a training runs or before the dataset is loaded (the button is then disabled, not dead). */
    onRetrain: busy || !dataset ? null : () => void retrain(),
    /** "More about the model" */
    knows: dataset
      ? {
          trainSize: dataset.items.filter((i) => i.split === "train").length,
          testSize: dataset.items.filter((i) => i.split === "test").length,
          faultTypes: dataset.labels.length,
          lyonExamples: dataset.items.filter((i) => i.agency === "lyon").length,
          historical: hist?.filter((i) => i.agency === "idf").length ?? 0,
          collectedTotal: dataset.collected?.total ?? null,
          collectedToday: dataset.collected?.today ?? null,
          baselineAccuracy: runs?.[runs.length - 1]?.metrics?.baselineAccuracy ?? null,
        }
      : null,
  };
}
