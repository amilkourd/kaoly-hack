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
import { RouteCard } from "../components/RouteCard";
import { ValidationBar } from "../components/ValidationBar";
import { cx } from "../components/cx";
import { ArcGauge } from "../components/ArcGauge";
import { CARD_TITLE, GLASS_CARD, GLASS_ROUND, GLASS_TILE } from "../components/glass";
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

const COL = "flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto [scrollbar-width:none]";

/** Une ligne de la liste (64 px) : avatar, client, la panne dessous, le créneau, l'icône de panne. */
function Row({ r, selected, onSelect }: { r: ConsoleRequest; selected: boolean; onSelect?: () => void }) {
  const inner = (
    <>
      {r.technician ? <Avatar seed={r.technician.id} name={r.technician.name} src={r.technician.src} size={38} /> : <InitialsDisc name={r.client.name} src={r.client.src} size={38} tone={discTone(r.id)} />}
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[14px] leading-tight font-medium text-[#111]">{r.client.name}</span>
          {r.live && <span role="img" aria-label="Live" className="size-[7px] shrink-0 rounded-full bg-[#8cc46a]" />}
        </span>
        <span className="mt-1 flex items-center gap-2 text-[12px] leading-tight text-[rgba(17,17,17,0.6)]">
          <span className="min-w-0 flex-1 truncate">{r.title}</span>
          {r.slot && <span className="shrink-0 tabular-nums">{r.slot}</span>}
        </span>
      </span>
      {r.fault && <FaultIcon kind={r.fault} size={32} />}
    </>
  );
  const cls = cx("flex h-16 w-full shrink-0 items-center gap-3 rounded-[18px] px-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#111]/40", selected ? "bg-white/85 shadow-[0_6px_18px_-10px_rgba(40,70,100,0.35)]" : onSelect && "hover:bg-white/45");
  return <div role="listitem">{onSelect ? <button type="button" aria-pressed={selected} onClick={onSelect} className={cls}>{inner}</button> : <div className={cls}>{inner}</div>}</div>;
}

function Attachment({ a, onOpen }: { a: ConsoleAttachment; onOpen?: (a: ConsoleAttachment) => void }) {
  const media = "absolute inset-0 size-full object-cover";
  const body = (
    <>
      {a.thumb || a.videoSrc ? (
        <span className="relative block min-h-[56px] w-full flex-1 overflow-hidden rounded-[12px] bg-white/60">
          {a.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.thumb} alt="" className={media} />
          ) : (
            <video src={`${a.videoSrc}#t=0.1`} preload="metadata" muted playsInline className={media} />
          )}
          {a.kind !== "photo" && a.kind !== "file" && (
            <span className="absolute top-1/2 left-1/2 flex size-[34px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111]"><IconPlay size={15} /></span>
          )}
        </span>
      ) : (
        <IconDisc tone={a.kind === "file" ? "blue" : "peach"} size={44}>
          {a.kind === "file" ? <IconFile size={20} /> : a.kind === "photo" ? <IconField size={20} /> : <IconPlay size={20} />}
        </IconDisc>
      )}
      <span className="mt-auto block w-full min-w-0 text-left">
        <span className="block truncate text-[15px] leading-tight font-medium text-[#111]">{a.title}</span>
        {a.meta && <span className="mt-1.5 block truncate text-[12px] leading-tight text-[rgba(17,17,17,0.6)] tabular-nums">{a.meta}</span>}
      </span>
    </>
  );
  const cls = cx(GLASS_TILE, "flex min-h-[96px] w-full flex-1 flex-col items-start gap-3 outline-none");
  const live = "transition-colors hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-[#111]/40";
  if (a.href) return <a href={a.href} target="_blank" rel="noreferrer" className={cx(cls, live)}>{body}</a>;
  if (onOpen) return <button type="button" onClick={() => onOpen(a)} className={cx(cls, live)}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

/** Créneau réel lu dans le texte déjà mis en forme (« 08:00 – 10:00 ») : heures décimales, ou null. */
function slotHours(slot?: string | null): [number, number] | null {
  const m = slot?.match(/(\d{1,2})[:h](\d{2})\s*[–—-]\s*(\d{1,2})[:h](\d{2})/);
  if (!m) return null;
  const a = +m[1] + +m[2] / 60;
  const b = +m[3] + +m[4] / 60;
  return b > a && b <= 24 ? [a, b] : null;
}

/** Barre de journée : piste 08 → 18 (élargie si le créneau en sort), segment noir sur le créneau réel. */
function DayBar({ from, to }: { from: number; to: number }) {
  const lo = Math.min(8, Math.floor(from));
  const hi = Math.max(18, Math.ceil(to));
  const marks: number[] = [];
  for (let h = lo; h <= hi; h += 2) marks.push(h);
  const pct = (h: number) => ((h - lo) / (hi - lo)) * 100;
  return (
    <div className="flex min-h-[56px] flex-1 flex-col gap-2" aria-hidden>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[16px] bg-[rgba(17,17,17,0.05)]">
        {marks.slice(1, -1).map((h) => <span key={h} className="absolute inset-y-0 w-px bg-[rgba(17,17,17,0.07)]" style={{ left: `${pct(h)}%` }} />)}
        <span className="absolute inset-y-0 rounded-[16px] bg-[#111]" style={{ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` }} />
      </div>
      <div className="relative h-3 text-[11px] leading-none text-[rgba(17,17,17,0.6)] tabular-nums">
        {marks.map((h, k) => <span key={h} className={cx("absolute top-0", k === 0 ? "" : k === marks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${pct(h)}%` }}>{String(h).padStart(2, "0")}</span>)}
      </div>
    </div>
  );
}

export function ConsoleScreen({ requests, selectedId, onSelect, onOpen, detail, onCallBack, onReject, onVoice, onApprove, decisionDisabled, onRoute, onAttachmentOpen, ask, aside, className }: ConsoleScreenProps) {
  const cur = requests.find((r) => r.id === selectedId) ?? null;
  const asking = !!ask && ask.status !== "idle";
  const decide = !!(onReject || onVoice || onApprove);
  const tech = detail?.technician ?? cur?.technician ?? null;
  const slot = detail?.slot ?? cur?.slot ?? null;
  const conf = !detail?.causeConfirmed && typeof detail?.causeConfidence === "number" ? detail.causeConfidence : null;
  const place = detail?.place ?? null;
  const route = !place && cur?.route ? cur.route : null;
  const files = detail?.attachments ?? [];
  const causeCard = !!(detail?.cause || decide);
  const hours = slotHours(slot);
  // Colonne de droite seulement si une carte peut s'y étirer (pièces jointes) ; sinon l'adresse passe au milieu : jamais de trou.
  const side = files.length > 0;
  // Avec une carte « cause », le technicien et son créneau passent à droite ; la carte client s'étire si rien d'autre ne le fait.
  const visitSide = causeCard && side;
  const stretchRequest = conf === null && (visitSide || !hours);
  const where = (place || route) && (
    <RouteCard
      className="shrink-0"
      title={place ? place.title : cur!.client.name}
      subtitle={(place ? place.subtitle : cur!.client.place) ?? undefined}
      distance={place ? (place.distance && place.eta ? place.distance : null) : route!.distance}
      eta={place ? (place.distance && place.eta ? place.eta : null) : route!.eta}
      routeHref={(place ? place.href : route!.href) ?? undefined}
      onRoute={!place && !route!.href && onRoute ? () => onRoute(cur!.id) : undefined}
    />
  );
  const visit = (tech || slot) && (
    <section aria-label="Visit" className={cx(GLASS_CARD, "flex flex-col gap-3.5", hours ? "min-h-[186px] flex-1" : "shrink-0")}>
      {tech && (
        <div className="flex shrink-0 items-center gap-3">
          <Avatar seed={tech.id} name={tech.name} src={tech.src} size={44} />
          <span className="min-w-0 flex-1 truncate text-[16px] leading-tight font-medium text-[#111]">{tech.name}</span>
        </div>
      )}
      {slot && <p className="shrink-0 text-[22px] leading-tight font-light text-[#111] tabular-nums">{slot}</p>}
      {hours && <DayBar from={hours[0]} to={hours[1]} />}
    </section>
  );
  return (
    <div className={cx("grid min-h-0 content-start gap-4 lg:h-full lg:grid-cols-[1fr_1.42fr_1.19fr] lg:grid-rows-[minmax(0,1fr)]", className)}>
      <div className="flex min-h-0 min-w-0 flex-col gap-4">
        {ask && <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} className="h-[46px]! shrink-0 border border-white/80 bg-white/[0.55]! pl-5! shadow-none! [&_input]:text-[14px]!" />}
        {requests.length === 0 ? (
          <div className={cx(GLASS_CARD, "min-h-[160px]")}><EmptyState icon={<IconInbox size={24} />} label="Nothing waiting" tone="green" className="min-h-[120px]!" /></div>
        ) : (
          <div role="list" aria-label="Requests" className={cx(GLASS_CARD, "flex min-h-0 flex-col gap-1 overflow-y-auto p-2.5! [scrollbar-width:none]")}>
            {requests.map((r) => <Row key={r.id} r={r} selected={r.id === selectedId} onSelect={onSelect ? () => onSelect(r.id) : undefined} />)}
          </div>
        )}
      </div>

      {asking ? (
        <section aria-label="Answer" className={cx(GLASS_CARD, "flex min-h-0 items-start gap-4 self-start overflow-y-auto max-h-full lg:col-span-2 [scrollbar-width:none]")}>
          <AskAnswer status={ask!.status} answer={ask!.answer} sources={ask!.sources} error={ask!.error} onSourceSelect={ask!.onSourceSelect} className="flex-1" />
          {ask!.onClose && <button type="button" aria-label="Close" onClick={ask!.onClose} className={GLASS_ROUND}><IconClose size={18} /></button>}
        </section>
      ) : !cur ? (
        <section aria-label="Request" className={cx(GLASS_CARD, "self-start lg:col-span-2")}>
          <EmptyState icon={<IconInbox size={24} />} label={requests.length ? "Select a request" : "All caught up"} className="min-h-[120px]!" />
        </section>
      ) : (
        <>
          <div className={cx(COL, !side && "lg:col-span-2")}>
            <section aria-label="Request" className={cx(GLASS_CARD, "flex flex-col gap-4", stretchRequest ? "min-h-[150px] flex-1" : "shrink-0")}>
              <header className="flex items-center gap-3">
                <InitialsDisc name={cur.client.name} src={cur.client.src} size={52} tone="peach" />
                <h2 className="min-w-0 flex-1 text-[17px]! leading-tight font-medium text-[#111]">{cur.client.name}</h2>
                {aside}
                {detail?.callHref ? (
                  <a href={detail.callHref} aria-label="Call back" title="Call back" className={GLASS_ROUND}><IconCall size={19} /></a>
                ) : onCallBack ? (
                  <button type="button" onClick={onCallBack} aria-label="Call back" title="Call back" className={GLASS_ROUND}><IconCall size={19} /></button>
                ) : null}
                {onOpen && <button type="button" aria-label="Open the full record" title="Open the full record" onClick={() => onOpen(cur.id)} className={GLASS_ROUND}><IconArrowUpRight size={19} /></button>}
              </header>
              <div className={cx("flex items-center gap-3.5", stretchRequest && "min-h-0 flex-1")}>
                {cur.fault && <FaultIcon kind={cur.fault} size={46} />}
                <p className="min-w-0 flex-1 text-[clamp(20px,1.75vw,26px)] leading-[1.2] font-light tracking-[-0.01em] text-balance text-[#111]">
                  {detail?.quote ? `“${detail.quote.replace(/^["“”«\s]+|["“”»\s]+$/g, "")}”` : cur.title}
                </p>
              </div>
            </section>

            {causeCard && (
              <section aria-label={detail?.causeConfirmed ? "Confirmed on site" : "Likely cause"} title={detail?.hint ?? undefined} className={cx(GLASS_CARD, "flex min-h-0 flex-col gap-3.5", conf !== null ? "min-h-[250px] flex-1" : "shrink-0")}>
                {detail?.cause && <h2 className={cx(CARD_TITLE, "flex h-[24px] shrink-0 items-center")}>{detail.causeConfirmed ? "Confirmed on site" : "Likely cause"}</h2>}
                {conf !== null && (
                  <div className="flex min-h-[90px] flex-1 flex-col">
                    <ArcGauge fluid sweep={270} value={conf} display={`${Math.round(conf * 100)}%`} />
                  </div>
                )}
                {detail?.cause && <p className="shrink-0 text-[15px] leading-snug text-[#111]">{detail.cause}</p>}
                {decide && <ValidationBar className="shrink-0" onReject={onReject} onEdit={onVoice} onValidate={onApprove} isDisabled={decisionDisabled} model={null} />}
              </section>
            )}
            {!side && where}
            {!visitSide && visit}
          </div>

          {side && (
            <div className={COL}>
              {where}
              {visitSide && visit}
              <section aria-label="Attachments" className={cx(GLASS_CARD, "flex min-h-0 flex-1 flex-col gap-2.5 p-3!")}>
                {files.map((a) => <Attachment key={a.id} a={a} onOpen={onAttachmentOpen} />)}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
