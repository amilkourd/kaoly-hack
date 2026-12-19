"use client";
/**
 * ConsoleScreen — la Console Bureau, à l'identique de `design/references/concepts/concept-console.jpg`.
 *
 * Deux colonnes de même hauteur dans le cadre : à gauche (≈ 36 %) la pilule « Ask the Brain » puis la pile de cartes
 * (elle défile à l'intérieur) ; à droite UN grand panneau : la fiche de la demande sélectionnée.
 * Aucune donnée, aucun appel réseau, aucun minuteur : tout vient des props, l'appelant branche les vraies données.
 * À poser dans `ScreenShell active="console"`.
 *
 * Une carte = avatar + nom du technicien (ou pastille + nom du client s'il n'y a pas de technicien), la panne en gras,
 * le créneau. La fiche = le client, sa phrase en très grand, la cause probable, les pièces jointes, trois pilules.
 * Tout le reste vit derrière le bouton ↗ (`onOpen`).
 *
 * Tout ce qui peut manquer est optionnel : sans `quote` le titre de la demande est affiché en grand, sans `cause` la
 * ligne disparaît, sans `attachments` pas de carte, sans `onReject` / `onVoice` / `onApprove` pas de pilule
 * (jamais de bouton mort). États vides : une icône seule. Aucune phrase d'explication, d'aide ou d'état dans l'écran.
 */
import type { ReactNode } from "react";
import type { InterventionStatus, Site } from "../types";
import { IconArrowUpRight, IconCall, IconClose, IconField, IconFile, IconInbox, IconPlay } from "../icons";
import { AskAnswer, AskField, type AskSource, type AskStatus } from "../components/AskBar";
import { Avatar, InitialsDisc } from "../components/Avatar";
import { FaultIcon, IconDisc, type FaultKey } from "../components/FaultIcon";
import { InterventionRow } from "../components/InterventionRow";
import { RouteCard } from "../components/RouteCard";
import { ValidationBar } from "../components/ValidationBar";
import { cx } from "../components/cx";
import { ArcGauge } from "../components/ArcGauge";
import { EmptyState } from "./ScreenShell";

export type ConsolePerson = { id: string; name: string; src?: string | null };
export type ConsoleFigure = { value: string; unit: string };

export type ConsoleRequest = {
  id: string;
  /** La panne en mots humains (« Cold room not cooling »). Jamais un code. */
  title: string;
  /** Créneau déjà mis en forme (« 08:00 – 10:00 »). */
  slot?: string | null;
  /** Technicien affecté : son avatar ouvre la carte. Absent : la pastille du client. */
  technician?: ConsolePerson | null;
  client: { name: string; place?: string | null; src?: string | null };
  site?: Site;
  /** Famille de panne : icône au trait dans une pastille teintée. */
  fault?: FaultKey | null;
  status?: InterventionStatus;
  /** 0..1, avancement réel : barre hachurée verte, seulement s'il existe. */
  progress?: number | null;
  /** Point vert à côté du nom : un échange est en cours sur cette demande (appel, dictée). */
  live?: boolean;
  /** Technicien en route : mini-carte pêche (distance, durée, « Route »). */
  route?: { distance?: ConsoleFigure | null; eta?: ConsoleFigure | null; href?: string | null } | null;
};

export type ConsoleAttachment = {
  id: string;
  kind?: "video" | "photo" | "file";
  title: string;
  /** Une ligne grise : durée, date… */
  meta?: string | null;
  /** Vignette (image). */
  thumb?: string | null;
  /** Vidéo : sa première image sert de vignette. */
  videoSrc?: string | null;
  href?: string | null;
};

export type ConsoleDetail = {
  /** La phrase du client, telle qu'il l'a dite. Affichée en très grand, entre guillemets. */
  quote?: string | null;
  /** Cause en mots humains. */
  cause?: string | null;
  /** false / absent : « Likely cause » (le modèle). true : « Confirmed on site » (le technicien). */
  causeConfirmed?: boolean;
  /** 0..1 : confiance du modèle dans la cause probable, en petit arc. */
  causeConfidence?: number | null;
  attachments?: ConsoleAttachment[];
  /** Lien `tel:` de rappel. Sans lien ni `onCallBack`, la pilule « Call back » n'est pas affichée. */
  callHref?: string | null;
  /** Ancienne ligne grise sous les pilules : n'est plus affichée (aucune phrase d'état dans l'écran), seulement en info-bulle. */
  hint?: string | null;
  /** Créneau mis en forme, affiché en grand sous la cause. */
  slot?: string | null;
  /** Technicien affecté : avatar illustré + nom, à côté du créneau. */
  technician?: ConsolePerson | null;
  /** Lieu réel : carte pêche pleine largeur (distance et durée seulement si les deux existent). */
  place?: { title: string; subtitle?: string | null; distance?: ConsoleFigure | null; eta?: ConsoleFigure | null; href?: string | null } | null;
};

/** Teinte stable d'un rond d'initiales, déterminée par l'identifiant. */
export function discTone(id: string): "peach" | "blue" | "green" {
  let h = 0;
  for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) >>> 0;
  return (["peach", "blue", "green"] as const)[h % 3];
}

export type ConsoleAsk = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (question: string) => void;
  status: AskStatus;
  answer?: string | null;
  sources?: AskSource[];
  error?: string | null;
  /** Ferme la réponse et revient à la fiche. */
  onClose?: () => void;
  onSourceSelect?: (source: AskSource) => void;
};

export type ConsoleScreenProps = {
  requests: ConsoleRequest[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Bouton ↗ (carte et fiche) : ouvre la fiche complète. Absent : ↗ sélectionne seulement la carte. */
  onOpen?: (id: string) => void;
  /** Fiche de la demande sélectionnée. null pendant le chargement : la fiche montre déjà le client et le titre. */
  detail?: ConsoleDetail | null;
  onCallBack?: () => void;
  onReject?: () => void;
  onVoice?: () => void;
  onApprove?: () => void;
  /** Désactive les trois pilules (lecture seule, envoi en cours). */
  decisionDisabled?: boolean;
  onRoute?: (id: string) => void;
  onAttachmentOpen?: (attachment: ConsoleAttachment) => void;
  /** « Ask the Brain » : sans cette prop, la pilule n'est pas affichée. */
  ask?: ConsoleAsk;
  /** Coin haut droit de la fiche (rare). */
  aside?: ReactNode;
  className?: string;
};

const ROUND = "flex size-[52px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";

function Attachment({ a, onOpen }: { a: ConsoleAttachment; onOpen?: (a: ConsoleAttachment) => void }) {
  const thumbCls = "h-[104px] w-[116px] shrink-0 rounded-[14px] bg-(--k-surface3) object-cover";
  const body = (
    <>
      {a.thumb || a.videoSrc ? (
        <span className="relative block shrink-0">
          {a.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.thumb} alt="" className={thumbCls} />
          ) : (
            <video src={`${a.videoSrc}#t=0.1`} preload="metadata" muted playsInline className={thumbCls} />
          )}
          {a.kind !== "photo" && a.kind !== "file" && (
            <span className="absolute top-1/2 left-1/2 flex size-[40px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-(--k-text)"><IconPlay size={18} /></span>
          )}
        </span>
      ) : (
        <IconDisc tone={a.kind === "file" ? "blue" : "peach"} size={64}>
          {a.kind === "file" ? <IconFile size={26} /> : a.kind === "photo" ? <IconField size={26} /> : <IconPlay size={26} />}
        </IconDisc>
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-display text-[19px] leading-tight font-semibold text-(--k-text)">{a.title}</span>
        {a.meta && <span className="mt-1.5 block truncate text-[16px] leading-tight text-(--k-faint) tabular-nums">{a.meta}</span>}
      </span>
    </>
  );
  const cls = "flex w-full min-w-0 items-center gap-5 rounded-[20px] bg-(--k-surface) p-4 outline-none";
  if (a.href) return <a href={a.href} target="_blank" rel="noreferrer" className={cx(cls, "transition-colors hover:bg-(--k-surface2) focus-visible:ring-2 focus-visible:ring-(--k-text)/40")}>{body}</a>;
  if (onOpen) return <button type="button" onClick={() => onOpen(a)} className={cx(cls, "transition-colors hover:bg-(--k-surface2) focus-visible:ring-2 focus-visible:ring-(--k-text)/40")}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export function ConsoleScreen({ requests, selectedId, onSelect, onOpen, detail, onCallBack, onReject, onVoice, onApprove, decisionDisabled, onRoute, onAttachmentOpen, ask, aside, className }: ConsoleScreenProps) {
  const cur = requests.find((r) => r.id === selectedId) ?? null;
  const asking = !!ask && ask.status !== "idle";
  const decide = !!(onReject || onVoice || onApprove);
  return (
    <div className={cx("grid h-full min-h-0 gap-5 p-5 pl-0 max-lg:h-auto lg:grid-cols-[minmax(330px,36%)_minmax(0,1fr)]", className)}>
      <div className="flex min-h-0 min-w-0 flex-col gap-4">
        {ask && <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} />}
        {requests.length === 0 ? (
          <div className="min-h-0 flex-1 rounded-[26px] bg-(--k-glass) shadow-(--k-shadow)"><EmptyState icon={<IconInbox size={30} />} label="Nothing waiting" tone="green" /></div>
        ) : (
          <div role="list" aria-label="Requests" className="-mx-4 -mb-5 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-5 [scrollbar-width:none]">
            {requests.map((r) => (
              <InterventionRow
                key={r.id}
                client={r.client.name}
                site={r.site ?? "paris"}
                predictedFault={r.title}
                status={r.status ?? "nouveau"}
                time={r.slot ?? undefined}
                technician={r.technician}
                fault={r.fault}
                selected={r.id === selectedId}
                onSelect={onSelect ? () => onSelect(r.id) : undefined}
                onOpen={onOpen ? () => onOpen(r.id) : undefined}
                progress={r.progress}
                live={r.live}
                avatar={r.technician ? undefined : <InitialsDisc name={r.client.name} src={r.client.src} size={50} tone={discTone(r.id)} />}
                footer={
                  r.route ? (
                    <RouteCard
                      title={r.client.name}
                      subtitle={r.client.place ?? undefined}
                      distance={r.route.distance}
                      eta={r.route.eta}
                      routeHref={r.route.href ?? undefined}
                      onRoute={!r.route.href && onRoute ? () => onRoute(r.id) : undefined}
                    />
                  ) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      <section aria-label={asking ? "Answer" : "Request"} className="flex min-h-0 min-w-0 flex-col overflow-y-auto rounded-[34px] bg-(--k-glass) p-8 shadow-(--k-shadow) [scrollbar-width:none] xl:p-12">
        {asking ? (
          <>
            <div className="mb-8 flex items-start justify-end">
              {ask!.onClose && <button type="button" aria-label="Close" onClick={ask!.onClose} className={ROUND}><IconClose size={22} /></button>}
            </div>
            <AskAnswer status={ask!.status} answer={ask!.answer} sources={ask!.sources} error={ask!.error} onSourceSelect={ask!.onSourceSelect} />
          </>
        ) : !cur ? (
          <EmptyState icon={<IconInbox size={30} />} label={requests.length ? "Select a request" : "All caught up"} />
        ) : (
          <>
            <header className="flex items-center gap-6">
              <InitialsDisc name={cur.client.name} src={cur.client.src} size={92} tone="peach" />
              <h1 className="min-w-0 flex-1 font-display text-[25px]! leading-[1.2] font-bold tracking-[-0.015em]">{cur.client.name}</h1>
              {aside}
              {(detail?.callHref || onCallBack) &&
                (detail?.callHref ? (
                  <a href={detail.callHref} className="flex h-[58px] shrink-0 items-center gap-3 rounded-full border border-(--k-border-strong) bg-(--k-glass) px-6 text-[17px] text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40"><IconCall size={21} />Call back</a>
                ) : (
                  <button type="button" onClick={onCallBack} className="flex h-[58px] shrink-0 items-center gap-3 rounded-full border border-(--k-border-strong) bg-(--k-glass) px-6 text-[17px] text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40"><IconCall size={21} />Call back</button>
                ))}
              {onOpen && <button type="button" aria-label="Open the full record" title="Open the full record" onClick={() => onOpen(cur.id)} className={ROUND}><IconArrowUpRight size={22} /></button>}
            </header>

            <p className="mt-10 font-display text-[clamp(28px,3.05vw,46px)] leading-[1.2] font-semibold tracking-[-0.012em] text-balance text-(--k-text)">
              {detail?.quote ? `“${detail.quote.replace(/^["“”«\s]+|["“”»\s]+$/g, "")}”` : cur.title}
            </p>

            {(detail?.cause || cur.fault) && (
              <div className="mt-8 flex items-center gap-4">
                {cur.fault && <FaultIcon kind={cur.fault} size={44} />}
                {!detail?.causeConfirmed && typeof detail?.causeConfidence === "number" && (
                  <ArcGauge value={detail.causeConfidence} display={`${Math.round(detail.causeConfidence * 100)}%`} size={96} tone="green" />
                )}
                {detail?.cause && (
                  <p className="text-[20px] leading-snug text-(--k-faint)">
                    <span className="font-semibold text-(--k-muted)">{detail.causeConfirmed ? "Confirmed on site:" : "Likely cause:"}</span> {detail.cause}
                  </p>
                )}
              </div>
            )}

            {(detail?.slot || detail?.technician) && (
              <div className="mt-8 flex items-center gap-4">
                {detail.technician && <Avatar seed={detail.technician.id} name={detail.technician.name} src={detail.technician.src} size={56} />}
                {detail.technician && <span className="min-w-0 truncate text-[20px] leading-tight font-semibold text-(--k-text)">{detail.technician.name}</span>}
                {detail.slot && <span className="ml-auto shrink-0 font-display text-[28px] leading-none font-semibold text-(--k-faint) tabular-nums">{detail.slot}</span>}
              </div>
            )}

            {detail?.place && (
              <RouteCard
                className="mt-6"
                title={detail.place.title}
                subtitle={detail.place.subtitle ?? undefined}
                distance={detail.place.distance && detail.place.eta ? detail.place.distance : null}
                eta={detail.place.distance && detail.place.eta ? detail.place.eta : null}
                routeHref={detail.place.href ?? undefined}
              />
            )}

            {!!detail?.attachments?.length && (
              <div className="mt-6 flex flex-col gap-3">
                {detail.attachments.map((a) => <Attachment key={a.id} a={a} onOpen={onAttachmentOpen} />)}
              </div>
            )}

            {decide && (
              <div className="mt-auto pt-10" title={detail?.hint ?? undefined}>
                <ValidationBar size="lg" onReject={onReject} onEdit={onVoice} onValidate={onApprove} isDisabled={decisionDisabled} model={null} />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
