/**
 * ask() — le Cerveau Brévane. SERVEUR UNIQUEMENT.
 * 1. indexation au vol du périmètre (intervention / équipement / client)
 * 2. lecture directe (context_for, puis historique de l'équipement)
 * 3. recherche vectorielle filtrée par site selon le rôle
 * 4. chiffres du cockpit (CEO uniquement)
 * 5. rédaction UNIQUEMENT à partir des sources ; sinon known:false « Je ne sais pas »
 */
import { embed, chat } from "./gateway";
import { indexScope, coverage, sbAny } from "./indexer";
import { contextFor } from "./context";
import { directHistory, resolveScope, scopeLabel } from "./direct";
import { codesToWords } from "./faults";
import { isFigureQuestion, isMarginQuestion, loadFigures } from "./figures";
import { T, toBrainSource, toSourceRow } from "./schema";
import { anonymize } from "../anonymize";
import type { AskRequest, AskResponse, BrainSource } from "./types";

/**
 * Similarité cosinus minimale pour qu'une source vectorielle compte. Mesurée (packages/ml/brain/eval-threshold.mjs,
 * docs/EVALS.md) : questions avec réponse ≥ 0,548, questions hors sujet ≤ 0,397 → seuil au milieu, 0,47.
 * Quand la recherche est déjà restreinte à un équipement / client, le périmètre garantit la pertinence : 0,30.
 */
export const SIMILARITY_MIN = Number(process.env.BRAIN_SIMILARITY_MIN ?? 0.47);
export const SIMILARITY_MIN_SCOPED = 0.3;
const MAX_SOURCES = 8;

export function detectLang(q: string): "fr" | "en" {
  const s = ` ${q.toLowerCase()} `;
  const en = (s.match(/ (the|what|why|when|which|who|how|is|are|was|last|did|does|on|this|of|lower|higher) /g) ?? []).length;
  const fr = (s.match(/ (le|la|les|quel|quelle|pourquoi|quand|est|sur|ce|cette|des|du|une|un|dernière|dernier|plus) /g) ?? []).length + (/[éèêàçù]/.test(s) ? 2 : 0);
  return en > fr ? "en" : "fr";
}

const DONT_KNOW = { fr: "Je ne sais pas.", en: "I don't know." };
const MARGIN_REFUSAL = {
  fr: "Je ne sais pas : les chiffres de marge sont réservés à la direction.",
  en: "I don't know: margin figures are reserved for management.",
};

function siteScope(req: AskRequest): "paris" | "lyon" | null {
  if (req.role === "bureau_paris") return "paris";
  if (req.role === "bureau_lyon") return "lyon";
  if (req.role === "kelvin") return req.site ?? "paris"; // site obligatoire (vérifié par la route)
  return req.site ?? null;
}

export async function ask(req: AskRequest): Promise<AskResponse> {
  const question = anonymize(req.question.trim()).text;
  const lang = detectLang(question);
  const site = siteScope(req);
  const cov = await coverage().catch(() => null);
  const isCeo = req.role === "ceo";

  if (!isCeo && isMarginQuestion(question)) {
    return { known: false, answer: MARGIN_REFUSAL[lang], lang, sources: [], coverage: cov };
  }

  // 1. indexation au vol
  await indexScope(req).catch((e) => console.error("[brain] indexScope", e));

  const sources = new Map<string, BrainSource>();
  const add = (s: BrainSource) => {
    if (site && s.site && s.site !== site) return; // cloisonnement par site
    // L'intervention en cours n'est pas « la dernière intervention » : on garde seulement ses rapports et médias.
    if (req.interventionId && s.type === "intervention" && s.interventionId === req.interventionId) return;
    const k = s.type === "intervention" && s.interventionId ? `intervention:${s.interventionId}` : s.id; // lecture directe + index = une seule source
    if (!sources.has(k)) sources.set(k, { ...s, snippet: codesToWords(s.snippet), title: codesToWords(s.title) });
  };

  // 2. lecture directe
  if (req.interventionId) {
    try {
      const ctx = await contextFor(req.interventionId);
      ctx.sources.forEach(add);
    } catch (e) {
      console.error("[brain] context_for", e);
    }
  }
  // Périmètre de la fiche : l'intervention donne aussi son équipement et son client.
  const scoped = !!(req.interventionId || req.equipementId || req.clientId);
  const scope = scoped ? await resolveScope(req).catch(() => req) : req;

  // Historique réel de l'équipement ET du client (interventions + rapports + médias), le plus récent d'abord,
  // lu directement en SQL : ne dépend pas du seuil de similarité.
  if (scoped) {
    try {
      for (const src of await directHistory(scope)) add(src);
    } catch (e) {
      console.error("[brain] directHistory", e);
    }
  }

  // 3. recherche vectorielle : restreinte à l'équipement puis au client de la fiche s'il y en a une
  //    (aucun texte d'un autre client), sinon sur tout le site autorisé.
  const [qv] = await embed([question]);
  const searches: { eq: string | null; cl: string | null }[] = scoped
    ? [
        ...(scope.equipementId ? [{ eq: scope.equipementId, cl: null }] : []),
        ...(scope.clientId ? [{ eq: null, cl: scope.clientId }] : []),
      ]
    : [{ eq: null, cl: null }];
  const results = await Promise.all(
    searches.map((f) =>
      sbAny().rpc(T.match, {
        p_embedding: JSON.stringify(qv),
        p_match_count: MAX_SOURCES,
        p_site: site,
        p_equipement_id: f.eq,
        p_client_id: f.cl,
        p_include_tests: false,
      }),
    ),
  );
  for (const { data: matches, error } of results as { data: Record<string, unknown>[] | null; error: unknown }[]) {
    if (error) console.error("[brain] match", error);
    for (const m of matches ?? []) {
      const sim = Number(m.similarity ?? 0);
      if (sim < (scoped ? SIMILARITY_MIN_SCOPED : SIMILARITY_MIN)) continue;
      add(toBrainSource(toSourceRow(m), sim));
    }
  }

  // 4. chiffres du cockpit (CEO)
  if (isCeo && isFigureQuestion(question)) {
    for (const f of await loadFigures().catch(() => [])) sources.set(f.id, f);
  }

  // Chiffres d'abord, puis du plus récent au plus ancien (« dernière intervention » = la première datée).
  const list = [...sources.values()]
    .sort((a, b) => (a.type === "figure" ? -1 : 0) - (b.type === "figure" ? -1 : 0) || String(b.date ?? "").localeCompare(String(a.date ?? "")))
    .slice(0, MAX_SOURCES * 2);
  const fiche = scoped ? await scopeLabel(scope).catch(() => null) : null;
  if (!list.length) return { known: false, answer: DONT_KNOW[lang], lang, sources: [], coverage: cov };

  // 5. rédaction contrainte aux sources
  const ctx = list
    .map((s, i) => `[${i + 1}] (${s.type}${s.site ? `, ${s.site}` : ""}${s.date ? `, ${s.date.slice(0, 10)}` : ""}) ${s.title}\n${s.snippet}`)
    .join("\n\n");
  const voice = req.role === "kelvin";
  const sys =
    (voice
      ? `Ta réponse sera lue à voix haute au téléphone : 1 ou 2 phrases simples, sans numéro de source, sans code ni identifiant. `
      : "") +
    `Tu es la mémoire de l'entreprise Brévane (maintenance froid et cuisine pro, Paris et Lyon). ` +
    `Réponds UNIQUEMENT avec les informations des sources numérotées ci-dessous, en 1 à 4 phrases courtes, ` +
    `en ${lang === "en" ? "anglais" : "français"}. Cite chaque affirmation avec [n]. Recopie les chiffres exactement et n'en calcule aucun nouveau (pas d'écart, de ratio ni de total). N'écris jamais de code panne ni d'identifiant de dossier : décris la panne avec des mots. ` +
    `Les sources sont triées de la plus récente à la plus ancienne. ` +
    (fiche ? `La question est posée depuis la fiche du ${fiche} : « ce client » et « cette machine » désignent ceux-là, et toutes les sources d'intervention les concernent. ` : "") +
    `N'invente rien. Si les sources ne permettent pas de répondre à la question, réponds exactement : NO_ANSWER`;
  const raw = await chat([
    { role: "system", content: sys },
    { role: "user", content: `Sources :\n${ctx}\n\nQuestion : ${question}` },
  ]);
  if (!raw || /NO_ANSWER/.test(raw)) return { known: false, answer: DONT_KNOW[lang], lang, sources: [], coverage: cov };
  const cited = new Set([...raw.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1));
  const used = cited.size ? list.filter((_, i) => cited.has(i)) : list;
  // Renumérote les citations dans l'ordre des sources renvoyées
  const remap = new Map(list.map((s, i) => [i, used.indexOf(s)]));
  const answer = raw.replace(/\[(\d+)\]/g, (_m, n) => {
    const k = remap.get(Number(n) - 1);
    return k != null && k >= 0 ? `[${k + 1}]` : "";
  });
  const clean = codesToWords(answer);
  const spoken = voice
    ? clean.replace(/\s*\[\d+\]/g, "").replace(/\b(?:INT|PLAN|EQ|CLI|CT|LY\d{2})-[\w-]+\b/g, "").replace(/\s{2,}/g, " ").trim()
    : clean;
  return { known: true, answer: spoken, lang, sources: used, coverage: cov };
}
