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
import { IconArrowUpRight, IconBrain, IconTag } from "../icons";
import { AskAnswer, AskField, AskSuggestions, type AskSource, type AskStatus } from "../components/AskBar";
import { TrainingStatus } from "../components/TrainingStatus";
import { cx } from "../components/cx";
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

const ROUND = "flex size-[46px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";

export function BrainScreen({ ask, model, assistant = { name: "Kelvin", role: "AI assistant" }, children, className }: BrainScreenProps) {
  const idle = ask.status === "idle";
  return (
    <div className={cx("flex min-h-full flex-col gap-5 p-5 pl-0", className)}>
      <div className="flex w-full max-w-[820px] flex-col gap-3">
        <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} className="h-[68px]! pl-8! [&_input]:text-[19px]!" />
        {(idle || ask.status === "unknown" || ask.status === "error") && !!ask.suggestions?.length && <AskSuggestions suggestions={ask.suggestions} onPick={(q) => { ask.onChange(q); ask.onSubmit(q); }} />}
      </div>
      <div className={cx("grid flex-1 items-stretch gap-4", model && "lg:grid-cols-[minmax(0,1fr)_minmax(280px,27%)]")}>
        <section aria-label="Answer" className="flex min-w-0 flex-col rounded-[34px] bg-(--k-glass) p-8 text-(--k-text) shadow-(--k-shadow) xl:p-9">
          {idle ? (
            <EmptyState icon={<IconBrain size={30} />} label="Ask the Brain" />
          ) : (
            <AskAnswer status={ask.status} title={ask.title} answer={ask.answer} sources={ask.sources} error={ask.error} coverage={ask.coverage} onSourceSelect={ask.onSourceSelect} assistant={assistant} />
          )}
        </section>
        {model && (
          <TrainingStatus
            label={model.label ?? "Model"}
            icon={<IconTag size={22} />}
            value={model.value}
            unit={model.unit}
            caption={model.caption}
            progress={model.progress}
            className="rounded-[34px]! xl:p-9!"
            action={
              (model.onRetrain || model.onOpen || model.href) && (
                <div className="flex items-center gap-3">
                  {model.onRetrain && (
                    <button type="button" onClick={model.onRetrain} disabled={model.training} className="h-[62px] min-w-0 flex-1 rounded-full bg-(--k-rail) px-6 text-[19px] font-semibold text-white outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2 disabled:opacity-60">
                      {model.training ? "Training…" : "Retrain"}
                    </button>
                  )}
                  {model.href ? (
                    <a href={model.href} aria-label="Open the model" className={cx(ROUND, "size-[62px]!")}><IconArrowUpRight size={22} /></a>
                  ) : model.onOpen ? (
                    <button type="button" onClick={model.onOpen} aria-label="Open the model" className={cx(ROUND, "size-[62px]!")}><IconArrowUpRight size={22} /></button>
                  ) : null}
                </div>
              )
            }
          />
        )}
      </div>
      {children}
    </div>
  );
}
