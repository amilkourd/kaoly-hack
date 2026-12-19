/**
 * DONNÉES FACTICES — maquettes /design uniquement.
 * Aucun de ces noms, montants ou pourcentages ne vient des données Brévane.
 * Ils servent à juger la mise en page ; les apps réelles lisent Supabase.
 */
import type {
  AutomationTask,
  ContextChip,
  DatasetCounterItem,
  InterventionRowProps,
  OpsMapPoint,
  PlanningBlock,
  PlanningTechnician,
  TranscriptItem,
} from "@kaoly/ui";

export type FakeIntervention = Omit<InterventionRowProps, "selected" | "onSelect"> & { id: string; address: string };

export const FAKE_INTERVENTIONS: FakeIntervention[] = [
  { id: "f1", client: "Boulangerie Exemple (factice)", site: "paris", address: "Paris 11e", equipment: "Chambre froide positive", predictedFault: "Fuite de fluide frigorigène", confidence: 0.82, status: "a_valider", live: true, time: "14:02", technician: undefined },
  { id: "f2", client: "Traiteur Démo (factice)", site: "lyon", address: "Lyon 3e", equipment: "Vitrine réfrigérée", predictedFault: "Ventilateur évaporateur HS", confidence: 0.71, status: "nouveau", live: true, time: "13:57" },
  { id: "f3", client: "Restaurant Fictif A", site: "paris", address: "Paris 15e", equipment: "Armoire négative", predictedFault: "Givrage évaporateur", confidence: 0.64, status: "planifie", time: "13:40", technician: "Tech. P-03" },
  { id: "f4", client: "Supérette Test B", site: "lyon", address: "Villeurbanne", equipment: "Meuble froid", predictedFault: "Détendeur bloqué", confidence: 0.55, status: "en_cours", time: "12:15", technician: "Tech. L-01" },
  { id: "f5", client: "Cantine Fictive C", site: "paris", address: "Paris 19e", equipment: "Chambre froide négative", predictedFault: "Compresseur — surintensité", confidence: 0.88, status: "termine", time: "10:30", technician: "Tech. P-01" },
  { id: "f6", client: "Hôtel Démo D", site: "lyon", address: "Lyon 2e", equipment: "Machine à glaçons", predictedFault: "Sonde de température", confidence: 0.47, status: "probleme", time: "09:10", technician: "Tech. L-02" },
];

export const FAKE_TRANSCRIPT: TranscriptItem[] = [
  { kind: "message", channel: "appel", from: "client", text: "Bonjour, ma chambre froide ne descend plus en dessous de 8 °C depuis ce matin.", at: "14:00" },
  { kind: "message", channel: "appel", from: "agent", text: "Je vous retrouve… Vous êtes bien la boulangerie du 11e ? Est-ce que vous voyez du givre sur l'évaporateur ?", at: "14:00" },
  { kind: "action", label: "Client retrouvé", detail: "fiche Paris (factice)", at: "14:00" },
  { kind: "message", channel: "appel", from: "client", text: "Non, pas de givre, mais le moteur tourne sans arrêt.", at: "14:01" },
  { kind: "action", label: "Diagnostic prédit", detail: "fuite de fluide · 82 %", at: "14:01" },
  { kind: "action", label: "Intervention créée", detail: "à valider par le bureau", at: "14:02" },
  { kind: "message", channel: "whatsapp", from: "agent", text: "Votre demande est enregistrée. Un technicien vous recontacte pour le créneau.", at: "14:02" },
];

export const FAKE_CONTEXT: ContextChip[] = [
  { kind: "intervention", label: "Interv.", value: "#F-0001" },
  { kind: "machine", label: "Machine", value: "Chambre froide 6 m³" },
  { kind: "historique", label: "Historique", value: "2 pannes / 12 mois" },
  { kind: "appel", label: "Appel", value: "14:00, 2 min" },
  { kind: "heure", label: "Heure", value: "16:42" },
  { kind: "lieu", label: "Lieu", value: "Paris 11e" },
  { kind: "meteo", label: "Ext.", value: "6 °C" },
];

export const FAKE_TECHS: PlanningTechnician[] = [
  { id: "p1", name: "Tech. P-01", site: "paris" },
  { id: "p3", name: "Tech. P-03", site: "paris" },
  { id: "p4", name: "Tech. P-04", site: "paris" },
  { id: "l1", name: "Tech. L-01", site: "lyon" },
  { id: "l2", name: "Tech. L-02", site: "lyon" },
];

export const FAKE_SLOTS = ["8h", "9h", "10h", "11h", "12h", "13h", "14h", "15h", "16h", "17h"];

export const FAKE_BLOCKS: PlanningBlock[] = [
  { id: "b1", technicianId: "p1", start: 2, span: 2, label: "Cantine C", status: "termine" },
  { id: "b2", technicianId: "p3", start: 5, span: 2, label: "Restaurant A", status: "planifie" },
  { id: "b3", technicianId: "l1", start: 4, span: 3, label: "Supérette B", status: "en_cours" },
  { id: "b4", technicianId: "l2", start: 1, span: 2, label: "Hôtel D", status: "probleme" },
  { id: "b5", technicianId: "p4", start: 7, span: 2, label: "Boulangerie (à valider)", status: "a_valider" },
];

export const FAKE_POINTS: OpsMapPoint[] = [
  { id: "f1", kind: "intervention", site: "paris", lat: 48.859, lng: 2.38, label: "Boulangerie Exemple — à valider", status: "a_valider" },
  { id: "f3", kind: "intervention", site: "paris", lat: 48.841, lng: 2.29, label: "Restaurant Fictif A — planifié", status: "planifie" },
  { id: "f5", kind: "intervention", site: "paris", lat: 48.887, lng: 2.384, label: "Cantine Fictive C — terminé", status: "termine" },
  { id: "tp1", kind: "technicien", site: "paris", lat: 48.872, lng: 2.35, label: "Tech. P-01" },
  { id: "tp3", kind: "technicien", site: "paris", lat: 48.83, lng: 2.33, label: "Tech. P-03" },
  { id: "f2", kind: "intervention", site: "lyon", lat: 45.76, lng: 4.86, label: "Traiteur Démo — nouveau", status: "nouveau" },
  { id: "f4", kind: "intervention", site: "lyon", lat: 45.771, lng: 4.88, label: "Supérette Test B — en cours", status: "en_cours" },
  { id: "f6", kind: "intervention", site: "lyon", lat: 45.75, lng: 4.828, label: "Hôtel Démo D — problème", status: "probleme" },
  { id: "tl1", kind: "technicien", site: "lyon", lat: 45.77, lng: 4.875, label: "Tech. L-01" },
];

export const FAKE_DATASET: DatasetCounterItem[] = [
  { label: "Appels", count: 14, icon: "📞" },
  { label: "Vidéos", count: 6, icon: "🎥" },
  { label: "Validations", count: 31, icon: "✅" },
];

export const FAKE_AUTOMATION: AutomationTask[] = [
  { task: "Validation d'intervention", agreement: 0.93, samples: 120 },
  { task: "Devis standard", agreement: 0.86, samples: 64 },
  { task: "Facture", agreement: 0.78, samples: 41 },
  { task: "Contrat de maintenance", agreement: 0.52, samples: 9 },
];

export const FAKE_VERSIONS = [
  { x: 1, accuracy: 0.48 }, { x: 2, accuracy: 0.57 }, { x: 3, accuracy: 0.63 }, { x: 4, accuracy: 0.69 }, { x: 5, accuracy: 0.74 },
];

export const FAKE_CEO_KPIS = {
  paris: [
    { label: "Marge brute (mois)", value: "XX XXX €", delta: "+4 %", period: "vs mois -1" },
    { label: "Interventions / tech / jour", value: "3,1", delta: "+0,4", period: "7 j" },
    { label: "Délai moyen d'intervention", value: "26 h", delta: "−5 h", higherIsBetter: false, period: "7 j" },
  ],
  lyon: [
    { label: "Marge brute (mois)", value: "XX XXX €", delta: "−3 %", period: "vs mois -1", alert: "Sous l'objectif" },
    { label: "Interventions / tech / jour", value: "2,4", delta: "+0,2", period: "7 j" },
    { label: "Délai moyen d'intervention", value: "41 h", delta: "+2 h", higherIsBetter: false, period: "7 j" },
  ],
};

export const FAKE_MONEY_LEAKS = [
  { label: "Déplacements sans pièce (2e passage)", share: 0.34 },
  { label: "Saisie admin en double Paris / Lyon", share: 0.27 },
  { label: "Factures envoyées en retard", share: 0.21 },
  { label: "Heures sup. planning mal réparti", share: 0.18 },
];

export const FAKE_AGENT_LOG = [
  { at: "14:02", agent: "Agent vocal", action: "Intervention créée (Paris) — confiance 82 %" },
  { at: "13:58", agent: "Agent WhatsApp", action: "Photo reçue, rattachée à la demande (Lyon)" },
  { at: "13:41", agent: "Agent planning", action: "Créneau proposé à Tech. P-03 — validé par le bureau" },
  { at: "13:12", agent: "Modèle de validation", action: "Mode ombre : d'accord avec le bureau (devis)" },
  { at: "12:50", agent: "Agent rapport", action: "Rapport + facture prêts (Cantine C)" },
];

export const FAKE_TECH_TABLE = [
  { id: "p1", tech: "Tech. P-01", site: "Paris", interventions: 14, margin: 2140, admin: 3.5 },
  { id: "p3", tech: "Tech. P-03", site: "Paris", interventions: 11, margin: 1730, admin: 4.2 },
  { id: "p4", tech: "Tech. P-04", site: "Paris", interventions: 9, margin: 1210, admin: 5.0 },
  { id: "l1", tech: "Tech. L-01", site: "Lyon", interventions: 10, margin: 1340, admin: 6.1 },
  { id: "l2", tech: "Tech. L-02", site: "Lyon", interventions: 7, margin: 640, admin: 7.4 },
];

export const FAKE_TODAY_JOBS = [
  { id: "f1", label: "09:00 · Boulangerie Exemple · Chambre froide" },
  { id: "f3", label: "11:30 · Restaurant Fictif A · Armoire négative" },
  { id: "f5", label: "15:00 · Cantine Fictive C · Chambre froide nég." },
];

export const FAKE_TIMELINE = [
  { label: "Appel reçu", detail: "« ne descend plus sous 8 °C »", state: "done" as const, at: "14:00" },
  { label: "Panne prédite", detail: "Fuite de fluide · 82 %", state: "done" as const, at: "14:01" },
  { label: "Validée par le bureau", detail: "1 clic", state: "done" as const, at: "14:03" },
  { label: "Technicien en route", detail: "Tech. P-03 · pièce chargée", state: "current" as const, at: "14:20" },
  { label: "Rapport + facture", state: "todo" as const },
];

export const FAKE_ROUTE = {
  site: "paris" as const,
  path: [[2.33, 48.83], [2.335, 48.836], [2.345, 48.84], [2.352, 48.846], [2.36, 48.85], [2.37, 48.853], [2.38, 48.859]] as [number, number][],
  eta: { value: "20", unit: "minutes", label: "Tech. P-03" },
};

export const FAKE_MONEY = {
  columns: [["Paris", "Lyon"], ["Main-d'œuvre", "Pièces", "Déplacements", "Admin"], ["Marge", "Pertes évitables"]],
  links: [
    { source: "Paris", target: "Main-d'œuvre", value: 42 },
    { source: "Paris", target: "Pièces", value: 30 },
    { source: "Paris", target: "Déplacements", value: 12 },
    { source: "Paris", target: "Admin", value: 9 },
    { source: "Lyon", target: "Main-d'œuvre", value: 26 },
    { source: "Lyon", target: "Pièces", value: 18 },
    { source: "Lyon", target: "Déplacements", value: 14 },
    { source: "Lyon", target: "Admin", value: 13 },
    { source: "Main-d'œuvre", target: "Marge", value: 55 },
    { source: "Main-d'œuvre", target: "Pertes évitables", value: 13 },
    { source: "Pièces", target: "Marge", value: 40 },
    { source: "Pièces", target: "Pertes évitables", value: 8 },
    { source: "Déplacements", target: "Marge", value: 10 },
    { source: "Déplacements", target: "Pertes évitables", value: 16 },
    { source: "Admin", target: "Marge", value: 4 },
    { source: "Admin", target: "Pertes évitables", value: 18 },
  ],
};
