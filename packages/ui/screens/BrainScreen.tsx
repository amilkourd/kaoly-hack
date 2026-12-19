"use client";
/**
 * BrainScreen — le Cerveau, à l'identique de `design/references/concepts/concept-brain.jpg`.
 *
 * En haut la question dans la grande pilule ; dessous, à gauche, la carte de réponse (Kelvin · AI assistant, un titre gras,
 * le texte en grand, une rangée de cartes de sources de même hauteur) ; à droite la carte « Model » (un gros chiffre,
 * la barre hachurée, la pilule noire « Retrain »). Les deux cartes ont la même hauteur.
 * Aucune donnée, aucun appel réseau, aucun minuteur : `ask.status` et `model.training` reflètent l'état réel de l'appelant.
 * À poser dans `ScreenShell active="brain"`.
 *
 * Tout est optionnel : avant toute question la carte montre un état vide dessiné et les suggestions ; `model` absent →
 * pas de carte de droite ; `model.onRetrain` absent → pas de bouton ; `model.progress` absent → pas de barre.
 * Aucune phrase d'explication, d'aide ou d'état : un titre, des icônes, la donnée.
 */
import type { ReactNode } from "react";
import { IconArrowUpRight, IconBrain, IconSearch, IconTag } from "../icons";
import { ArcGauge, Sparkline } from "../components/ArcGauge";
import { AskAnswer, AskField, AskSuggestions, type AskSource, type AskStatus } from "../components/AskBar";
import { TrainingStatus } from "../components/TrainingStatus";
import { cx } from "../components/cx";
import { GLASS_CARD } from "../components/glass";
import { EmptyState } from "./ScreenShell";

export type BrainAsk = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (question: string) => void;
  status: AskStatus;
  /** Titre court de la réponse (facultatif). */
  title?: string | null;
  answer?: string | null;
  sources?: AskSource[];
  suggestions?: string[];
  error?: string | null;
  coverage?: { indexed: number; total: number } | null;
  onSourceSelect?: (source: AskSource) => void;
};

export type BrainModel = {
  /** « Model » par défaut. */
  label?: string;
  /** Chiffre déjà mis en forme (« 83 »). */
  value?: string | number | null;
  unit?: string;
  /** « correct diagnoses ». */
  caption?: string;
  /** 0..1 : la précision, ou l'avancement de l'entraînement en cours. */
  progress?: number | null;
  /** 0..1 : la précision affichée en jauge en arc. */
  ratio?: number | null;
  /** Précision des versions successives (0..1), dessinée en courbe. */
  history?: number[];
  /** true pendant un entraînement réel : le bouton est désactivé et dit « Training… ». */
  training?: boolean;
  onRetrain?: () => void;
  /** ↗ : le détail du modèle (courbes, jeu de données). */
  onOpen?: () => void;
  href?: string;
};

export type BrainScreenProps = {
  ask: BrainAsk;
  model?: BrainModel | null;
  /** Nom et rôle de l'assistant dans l'en-tête de la réponse. */
  assistant?: { name: string; role?: string };
  /** Sous les deux cartes : ce que l'app veut garder (courbes, compteurs). Facultatif. */
  children?: ReactNode;
  className?: string;
};

const DISC = "flex size-[40px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass-strong) text-(--k-text)";
const ROUND = "flex size-[46px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";

export function BrainScreen({ ask, model, assistant = { name: "Kelvin", role: "AI assistant" }, children, className }: BrainScreenProps) {
  const idle = ask.status === "idle";
  return (
    <div className={cx("flex flex-col gap-4 lg:h-full", className)}>
      <div className="flex w-full max-w-[560px] shrink-0 flex-col gap-3">
        <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} className="h-[46px]! border border-white/80 bg-white/[0.55]! pl-5! shadow-none! [&_input]:text-[14px]!" />
        {(ask.status === "unknown" || ask.status === "error") && !!ask.suggestions?.length && <AskSuggestions suggestions={ask.suggestions} onPick={(q) => { ask.onChange(q); ask.onSubmit(q); }} />}
      </div>
      <div className={cx("grid items-stretch gap-4 lg:grid-rows-[minmax(0,1fr)]", children ? "lg:h-full lg:shrink-0" : "lg:min-h-0 lg:flex-1", model && "lg:grid-cols-[minmax(0,1fr)_minmax(280px,30%)]")}>
        <section aria-label="Answer" className={cx(GLASS_CARD, "flex min-h-0 flex-col overflow-y-auto [scrollbar-width:none] max-lg:min-h-[320px]", idle && "self-start")}>
          {idle ? (
            ask.suggestions?.length ? (
              <div className="flex flex-1 flex-col">
                <div className="flex items-center gap-3"><span className={DISC}><IconSearch size={18} /></span><h2 className="text-[16px]! leading-none font-medium">Ask the Brain</h2></div>
                <div className="mt-4 grid flex-1 content-start gap-3 sm:grid-cols-2">
                  {ask.suggestions.map((q) => (
                    <button key={q} type="button" onClick={() => { ask.onChange(q); ask.onSubmit(q); }} className="flex min-h-[104px] flex-col justify-between gap-3 rounded-[18px] border border-white/60 bg-white/[0.46] p-3.5 text-left outline-none transition-colors hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-(--k-text)/40">
                      <span className={DISC}><IconSearch size={18} /></span>
                      <span className="text-[15px] leading-snug font-medium text-[#111]">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState icon={<IconSearch size={24} />} label="Ask the Brain" />
            )
          ) : (
            <AskAnswer status={ask.status} title={ask.title} answer={ask.answer} sources={ask.sources} error={ask.error} coverage={ask.coverage} onSourceSelect={ask.onSourceSelect} assistant={assistant} />
          )}
        </section>
        {model && (
          <section aria-label={model.label ?? "Model"} className={cx(GLASS_CARD, "flex min-h-0 flex-col overflow-hidden max-lg:min-h-[420px]")}>
            <div className="flex items-center gap-3">
              <span className={DISC}><IconTag size={20} /></span>
              <h2 className="min-w-0 flex-1 text-[16px]! leading-none font-medium">{model.label ?? "Model"}</h2>
              {model.href ? (
                <a href={model.href} aria-label="Open the model" className={ROUND}><IconArrowUpRight size={20} /></a>
              ) : model.onOpen ? (
                <button type="button" onClick={model.onOpen} aria-label="Open the model" className={ROUND}><IconArrowUpRight size={20} /></button>
              ) : null}
            </div>
            <div className="flex min-h-[90px] flex-1 flex-col py-2"><ArcGauge fluid value={model.ratio ?? null} display={model.value != null ? `${model.value}${model.unit ?? ""}` : null} label={model.caption} sweep={270} /></div>
            {model.training && typeof model.progress === "number" && (
              <div className="mt-3 h-[8px] w-full shrink-0 overflow-hidden rounded-full bg-(--k-surface2)" role="progressbar" aria-label="Training" aria-valuenow={Math.round(model.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-(--k-text)" style={{ width: `${Math.max(2, model.progress * 100)}%` }} />
              </div>
            )}
            {!!model.history && model.history.length > 1 && (
              <div className="mt-2 shrink-0" title={model.history.map((v, k) => `v${k + 1} ${(v * 100).toFixed(1)} %`).join(" · ")}>
                <Sparkline values={model.history} height={56} tone="ink" />
              </div>
            )}
            {model.onRetrain && (
              <button type="button" onClick={model.onRetrain} disabled={model.training} className="mt-3 h-[44px] w-full shrink-0 rounded-full bg-[#111] px-6 text-[15px] font-medium text-white outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2 disabled:opacity-60">
                Retrain
              </button>
            )}
          </section>
        )}
      </div>
      {children}
    </div>
  );
}
