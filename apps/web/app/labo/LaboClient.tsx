"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AccuracyChart,
  AutomationGauge,
  BrainScreen,
  DatasetCounter,
  DenseTable,
  Notice,
  PageGrid,
  ScreenShell,
  Stack,
  type AccuracyPoint,
  type AutomationTask,
  type DenseColumn,
} from "@kaoly/ui";
import type { Dataset, TrainingEvent } from "@kaoly/ml";
import { fetchLaboDataset, fetchRuns, saveModelRun, type SavedRun } from "@kaoly/ml/client";
import { db } from "../bureau/_lib/supabase";
import { useAsk, useBrainCoverage } from "../bureau/_components/AskBrain";
import { DEMO_ROLES, isDemoRole, readStoredRole, storeRole } from "../bureau/_lib/roles";
const HREFS = { console: "/bureau", cockpit: "/ceo", brain: "/labo", map: "/map", call: "/call" } as const;

export type BenchmarkRow = {
  key: string;
  model: string;
  testCases: number | null;
  accuracy: number | null;
  macroF1: number | null;
  calibrationError: number | null;
  latencyMs: number | null;
  device: string | null;
  autoShare: number | null;
};
export type Benchmark = { rows: BenchmarkRow[]; generatedAt: string | null; testSetSize: number | null; lyonAutoShare: number | null; lyonCases: number | null };

type Run = {
  id: string;
  version: string;
  accuracy: number;
  n_train: number | null;
  n_test: number | null;
  params: { epochs?: number; layers?: string; source?: string } | null;
  metrics: { baselineAccuracy?: number; finalLoss?: number } | null;
  created_at: string;
};

const EPOCHS = 20;
/** Shadow mode thresholds (docs/EVALS.md): ≥ 100 real office decisions overall, ≥ 30 per task, both outcomes present. */
const MIN_SHADOW_TOTAL = 100;
const MIN_SHADOW_SAMPLES = 30;
/** Agreement above which a task could be validated without the office. */
const AUTOMATION_THRESHOLD = 0.9;

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "training" }
  | { kind: "saving" }
  | { kind: "saved"; saved: SavedRun }
  | { kind: "error"; message: string; epoch: number | null; lastAccuracy: number | null };

const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)} %`;
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" });

export function LaboClient({ benchmark }: { benchmark: Benchmark | null }) {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [datasetError, setDatasetError] = useState<string | null>(null);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [servingId, setServingId] = useState<string | null | undefined>(undefined);
  const [brainRole, setBrainRole] = useState<string>("ceo");
  const coverage = useBrainCoverage();
  useEffect(() => {
    const r = readStoredRole();
    if (r) setBrainRole(r);
  }, []);
  const [event, setEvent] = useState<TrainingEvent | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [shadow, setShadow] = useState<{ total: number; withOpinion: number; tasks: AutomationTask[] } | null>(null);
  const [shadowError, setShadowError] = useState<string | null>(null);
  const [collected, setCollected] = useState<{ total: number; today: number } | null>(null);
  const [collectedError, setCollectedError] = useState<string | null>(null);

  /** Real collected examples, test rows excluded (the dataset endpoint does not filter est_test yet). */
  const loadCollected = useCallback(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const [all, today] = await Promise.all([
      db().from("dataset_items").select("id", { count: "exact", head: true }).eq("est_test", false),
      db().from("dataset_items").select("id", { count: "exact", head: true }).eq("est_test", false).gte("created_at", start.toISOString()),
    ]);
    if (all.error || today.error) return setCollectedError(`Could not count collected examples (code ${(all.error ?? today.error)?.code ?? "?"}).`);
    setCollected({ total: all.count ?? 0, today: today.count ?? 0 });
    setCollectedError(null);
  }, []);

  const loadDataset = useCallback(async () => {
    try {
      setDataset(await fetchLaboDataset());
      setDatasetError(null);
    } catch {
      setDatasetError("Could not load the training dataset.");
    }
  }, []);

  const loadRuns = useCallback(async () => {
    try {
      const j = (await fetchRuns()) as { runs?: Run[] };
      setRuns([...(j.runs ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)));
      setRunsError(null);
      // Which run /api/predict serves right now (GET returns servingRunId).
      const sv = await fetch("/api/predict", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      setServingId(sv && typeof sv.servingRunId === "string" ? sv.servingRunId : null);
    } catch {
      setRunsError("Could not load the training history.");
    }
  }, []);

  const loadShadow = useCallback(async () => {
    const { data, error } = await db().from("validations").select("objet_type, decision, prediction_modele").eq("est_test", false).limit(5000);
    if (error) return setShadowError(`Could not read office decisions (code ${error.code ?? "?"}).`);
    const rows = data ?? [];
    const by = new Map<string, { n: number; agree: number; approve: number; reject: number }>();
    let withOpinion = 0;
    for (const r of rows) {
      const pm = r.prediction_modele as { decision?: string } | null;
      if (!pm || typeof pm !== "object" || !pm.decision) continue;
      withOpinion++;
      const office = r.decision === "rejete" ? "refuser" : "valider";
      const t = by.get(r.objet_type) ?? { n: 0, agree: 0, approve: 0, reject: 0 };
      t.n++;
      if (office === "refuser") t.reject++;
      else t.approve++;
      if (pm.decision === office) t.agree++;
      by.set(r.objet_type, t);
    }
    const tasks = rows.length < MIN_SHADOW_TOTAL ? [] : [...by.entries()].filter(([, t]) => t.n >= MIN_SHADOW_SAMPLES && t.approve > 0 && t.reject > 0).map(([task, t]) => ({ task, agreement: t.agree / t.n, samples: t.n }));
    setShadow({ total: rows.length, withOpinion, tasks });
    setShadowError(null);
  }, []);

  useEffect(() => {
    void loadDataset();
    void loadRuns();
    void loadShadow();
    void loadCollected();
  }, [loadDataset, loadRuns, loadShadow, loadCollected]);

  // Live: new collected examples, new runs, new office decisions.
  useEffect(() => {
    const ch = db()
      .channel("labo")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dataset_items" }, (p) => {
        if (!(p.new as { est_test?: boolean }).est_test) {
          void loadDataset();
          void loadCollected();
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "model_runs" }, () => void loadRuns())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "validations" }, () => void loadShadow())
      .subscribe();
    return () => {
      void db().removeChannel(ch);
    };
  }, [loadDataset, loadRuns, loadShadow, loadCollected]);

  const counts = useMemo(() => {
    if (!dataset) return null;
    const hist = dataset.items.filter((i) => !i.collectedAt);
    return {
      train: dataset.items.filter((i) => i.split === "train").length,
      test: dataset.items.filter((i) => i.split === "test").length,
      idf: hist.filter((i) => i.agency === "idf").length,
      lyon: dataset.items.filter((i) => i.agency === "lyon").length,
      labels: dataset.labels,
    };
  }, [dataset]);

  const retrain = async () => {
    let lastEpoch: number | null = null;
    let lastAcc: number | null = null;
    try {
      setPhase({ kind: "loading" });
      const raw = await fetchLaboDataset();
      // Build agents' test examples (est_test) must never train the model.
      const tests = await db().from("dataset_items").select("id").eq("est_test", true);
      if (tests.error) throw new Error(`could not read test markers (code ${tests.error.code ?? "?"})`);
      const testIds = new Set((tests.data ?? []).map((r) => `DI-${r.id}`));
      const ds = { ...raw, items: raw.items.filter((i) => !(i.collectedAt && testIds.has(i.id))) };
      setDataset(ds);
      const { trainFull } = await import("@kaoly/ml/train");
      setEvent(null);
      setPhase({ kind: "training" });
      const res = await trainFull(ds, {
        epochs: EPOCHS,
        onEvent: async (e) => {
          lastEpoch = e.epoch;
          lastAcc = e.valAccuracy ?? e.accuracy;
          setEvent(e);
          // Yield one frame so the browser paints this epoch before the next one starts.
          await new Promise<void>((r) => requestAnimationFrame(() => r()));
        },
      });
      setPhase({ kind: "saving" });
      const saved = await saveModelRun(res.model);
      setPhase({ kind: "saved", saved });
      await loadRuns();
    } catch (e) {
      setPhase({ kind: "error", message: e instanceof Error ? e.message : String(e), epoch: lastEpoch, lastAccuracy: lastAcc });
    }
  };

  const busy = phase.kind === "loading" || phase.kind === "training" || phase.kind === "saving";
  const latest = runs && runs.length ? runs[runs.length - 1] : null;
  const versionPoints: AccuracyPoint[] = (runs ?? []).map((r, k) => ({ x: k + 1, accuracy: r.accuracy, label: when(r.created_at) }));

  const servingIdx = runs && servingId ? runs.findIndex((r) => r.id === servingId) : -1;
  const shown = servingIdx >= 0 ? runs![servingIdx] : latest;
  const shownVersion = shown && runs ? runs.findIndex((r) => r.id === shown.id) + 1 : null;
  const brain = useAsk({ role: brainRole });
  const modelValue: string | null =
    phase.kind === "training" && event?.valAccuracy != null ? (event.valAccuracy * 100).toFixed(1) : shown ? (shown.accuracy * 100).toFixed(1) : null;
  const modelCaption = modelValue != null ? "correct diagnoses" : phase.kind === "error" ? "training failed" : undefined;
  const modelProgress = phase.kind === "training" ? (event ? event.epoch / event.totalEpochs : 0) : busy ? null : shown ? shown.accuracy : null;
  const summary = "cursor-pointer list-none text-[16px] font-medium text-(--k-text) underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden";
  const h3 = "text-[16px] font-medium text-(--k-text)";

  return (
    <ScreenShell active="brain" hrefs={HREFS} homeHref="/" user={{ id: brainRole, name: DEMO_ROLES.find((r) => r.id === brainRole)?.label ?? "Office" }} roles={DEMO_ROLES.map((r) => ({ id: r.id, label: r.label }))} role={brainRole} onRoleChange={(id) => { if (isDemoRole(id)) { setBrainRole(id); storeRole(id); } }}>
      <BrainScreen
        ask={{
          value: brain.value,
          onChange: brain.setValue,
          onSubmit: (q) => void brain.ask(q),
          status: brain.status,
          answer: brain.answer,
          sources: brain.sources,
          error: brain.error,
          coverage,
          suggestions: ["Pourquoi la marge de Lyon est plus basse ?", "Quelles pannes reviennent le plus à Lyon ?"],
        }}
        model={{
          value: modelValue,
          unit: modelValue != null ? "%" : undefined,
          caption: modelCaption,
          progress: phase.kind === "training" ? modelProgress : null,
          ratio: phase.kind === "training" && event?.valAccuracy != null ? event.valAccuracy : shown ? shown.accuracy : null,
          history: (runs ?? []).map((r) => r.accuracy),
          training: busy,
          onRetrain: dataset ? () => void retrain() : undefined,
        }}
      />
    </ScreenShell>
  );
}

function BenchmarkTable({ benchmark: b }: { benchmark: Benchmark }) {
  const opt = (v: number | null, f: (x: number) => string) => (v == null ? "—" : f(v));
  const columns: DenseColumn<BenchmarkRow>[] = [
    { key: "model", header: "Model", value: (r) => r.model },
    { key: "n", header: "Test cases", value: (r) => r.testCases ?? -1, render: (r) => opt(r.testCases, (x) => x.toLocaleString("en-GB")), align: "right" },
    { key: "acc", header: "Accuracy", value: (r) => r.accuracy ?? -1, render: (r) => opt(r.accuracy, (x) => pct(x)), align: "right" },
    { key: "f1", header: "Macro F1", value: (r) => r.macroF1 ?? -1, render: (r) => opt(r.macroF1, (x) => x.toFixed(3)), align: "right" },
    { key: "ece", header: "Calibration error (lower is better)", value: (r) => r.calibrationError ?? 99, render: (r) => opt(r.calibrationError, (x) => x.toFixed(3)), align: "right" },
    { key: "lat", header: "Median latency", value: (r) => r.latencyMs ?? 1e9, render: (r) => opt(r.latencyMs, (x) => `${x < 1 ? x.toFixed(2) : x.toFixed(0)} ms${r.device ? ` · ${r.device}` : ""}`), align: "right" },
    { key: "auto", header: "Share it would validate alone", value: (r) => r.autoShare ?? -1, render: (r) => opt(r.autoShare, (x) => pct(x, 0)), align: "right" },
  ];
  return (
    <Stack>
      <h3 className="text-[16px] font-medium text-(--k-text)">Model benchmark</h3>
      <p className="text-[15px] text-(--k-muted)">
        {`Produced offline by services/laya/bench/run.sh${b.generatedAt ? ` on ${when(b.generatedAt)}` : ""}, on the same fixed test set${b.testSetSize ? ` of ${b.testSetSize.toLocaleString("en-GB")} interventions` : ""} for every model. Not recomputed on this page.`}
        {b.lyonAutoShare != null && ` Lyon: ${pct(b.lyonAutoShare, 0)} of ${b.lyonCases?.toLocaleString("en-GB") ?? "?"} requests would be routed to automatic validation; all go to office review.`}
      </p>
      <DenseTable columns={columns} rows={b.rows} rowKey={(r) => r.key} filterPlaceholder="Filter models…" />
    </Stack>
  );
}
