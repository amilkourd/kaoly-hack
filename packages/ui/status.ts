import type { InterventionStatus } from "./types";

/**
 * Statut base (`interventions.statut`, schéma v1) → statut affiché par StatusPill / InterventionRow / PlanningGrid.
 * a_planifier + pas encore validée → « à valider » si créée par un agent, sinon « nouveau ».
 */
export function toUiStatus(statut: string, opts?: { valideeAt?: string | null; creePar?: string | null }): InterventionStatus {
  switch (statut) {
    case "a_planifier":
      return opts?.creePar && opts.creePar !== "import" && !opts.valideeAt ? "a_valider" : "nouveau";
    case "planifiee":
      return "planifie";
    case "en_cours":
      return "en_cours";
    case "terminee":
      return "termine";
    case "en_attente_piece":
    case "client_absent":
    case "annulee":
      return "probleme";
    default:
      return "nouveau";
  }
}
