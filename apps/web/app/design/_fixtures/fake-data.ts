/**
 * DONNÉES FACTICES (sample data) — maquettes /design uniquement.
 * Aucun de ces noms, montants ou pourcentages ne vient des données Brévane.
 * Ils servent à juger la mise en page ; les apps réelles lisent Supabase.
 */
import type {
  AutomationTask,
  CockpitFlow,
  CockpitHighlight,
  CockpitSite,
  ConsoleDetail,
  ConsoleRequest,
  ContextChip,
  DatasetCounterItem,
  InterventionRowProps,
  MapScreenJob,
  MapScreenRoute,
  MapScreenTechnician,
  OpsMapPoint,
  PlanningBlock,
  PlanningTechnician,
  TranscriptItem,
} from "@kaoly/ui";

export type FakeIntervention = Omit<InterventionRowProps, "selected" | "onSelect"> & { id: string; address: string };

export const FAKE_INTERVENTIONS: FakeIntervention[] = [
  { id: "f1", client: "Boulangerie Exemple", site: "paris", address: "Paris 11e", equipment: "Chambre froide positive", predictedFault: "Refrigerant leak", confidence: 0.82, status: "a_valider", live: true, time: "14:02", technician: undefined },
  { id: "f2", client: "Traiteur Démo", site: "lyon", address: "Lyon 3e", equipment: "Vitrine réfrigérée", predictedFault: "Evaporator fan fault", confidence: 0.71, status: "en_cours", time: "13:57", technician: "Tech. L-01" },
  { id: "f3", client: "Restaurant Fictif A", site: "paris", address: "Paris 15e", equipment: "Armoire négative", predictedFault: "Iced evaporator", confidence: 0.64, status: "planifie", time: "13:40", technician: "Tech. P-03" },
  { id: "f4", client: "Supérette Test B", site: "lyon", address: "Villeurbanne", equipment: "Meuble froid", predictedFault: "Stuck expansion valve", confidence: 0.55, status: "nouveau", time: "12:15" },
  { id: "f5", client: "Cantine Fictive C", site: "paris", address: "Paris 19e", equipment: "Chambre froide négative", predictedFault: "Compressor overcurrent", confidence: 0.88, status: "termine", time: "10:30", technician: "Tech. P-01" },
  { id: "f6", client: "Hôtel Démo D", site: "lyon", address: "Lyon 2e", equipment: "Machine à glaçons", predictedFault: "Temperature probe fault", confidence: 0.47, status: "probleme", time: "09:10", technician: "Tech. L-02" },
];

export const FAKE_TRANSCRIPT: TranscriptItem[] = [
  { kind: "message", channel: "appel", from: "client", text: "Bonjour, ma chambre froide ne descend plus en dessous de 8 °C depuis ce matin.", at: "14:00" },
  { kind: "message", channel: "appel", from: "agent", text: "Je vous retrouve… Vous êtes bien la boulangerie du 11e ? Est-ce que vous voyez du givre sur l'évaporateur ?", at: "14:00" },
  { kind: "action", label: "Customer found", at: "14:00" },
  { kind: "message", channel: "appel", from: "client", text: "Non, pas de givre, mais le moteur tourne sans arrêt.", at: "14:01" },
  { kind: "action", label: "Possible cause found", at: "14:01" },
  { kind: "action", label: "Request created", at: "14:02" },
  { kind: "message", channel: "whatsapp", from: "agent", text: "Votre demande est enregistrée. Un technicien vous recontacte pour le créneau.", at: "14:02" },
];

export const FAKE_CONTEXT: ContextChip[] = [
  { kind: "machine", label: "Equipment", value: "6 m³" },
  { kind: "historique", label: "History, last 12 months", value: "2 faults" },
  { kind: "lieu", label: "Place", value: "Paris 11e" },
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
  { id: "b5", technicianId: "p4", start: 7, span: 2, label: "Boulangerie (to validate)", status: "a_valider" },
];

export const FAKE_POINTS: OpsMapPoint[] = [
  { id: "f1", kind: "intervention", site: "paris", lat: 48.859, lng: 2.3795, label: "Boulangerie Exemple — to validate", status: "a_valider" },
  { id: "f3", kind: "intervention", site: "paris", lat: 48.841, lng: 2.29, label: "Restaurant Fictif A — scheduled", status: "planifie" },
  { id: "f5", kind: "intervention", site: "paris", lat: 48.887, lng: 2.384, label: "Cantine Fictive C — done", status: "termine" },
  { id: "tp1", kind: "technicien", site: "paris", lat: 48.872, lng: 2.35, label: "Tech. P-01" },
  { id: "tp3", kind: "technicien", site: "paris", lat: 48.832, lng: 2.318, label: "Tech. P-04" },
  { id: "f2", kind: "intervention", site: "lyon", lat: 45.76, lng: 4.86, label: "Traiteur Démo — new", status: "nouveau" },
  { id: "f4", kind: "intervention", site: "lyon", lat: 45.771, lng: 4.88, label: "Supérette Test B — in progress", status: "en_cours" },
  { id: "f6", kind: "intervention", site: "lyon", lat: 45.75, lng: 4.828, label: "Hôtel Démo D — issue", status: "probleme" },
  { id: "tl1", kind: "technicien", site: "lyon", lat: 45.77, lng: 4.875, label: "Tech. L-01" },
];

export const FAKE_DATASET: DatasetCounterItem[] = [
  { label: "Appels", count: 14, icon: "📞" },
  { label: "Vidéos", count: 6, icon: "🎥" },
  { label: "Validations", count: 31, icon: "✅" },
];

export const FAKE_AUTOMATION: AutomationTask[] = [
  { task: "Request approval", agreement: 0.93, samples: 120 },
  { task: "Standard quote", agreement: 0.86, samples: 64 },
  { task: "Invoice", agreement: 0.78, samples: 41 },
  { task: "Maintenance contract", agreement: 0.52, samples: 9 },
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
  { label: "Call received", state: "done" as const, at: "14:00" },
  { label: "Possible cause found", state: "done" as const, at: "14:01" },
  { label: "Validated", state: "done" as const, at: "14:03" },
  { label: "Technician on the way", detail: "Part loaded", state: "current" as const, at: "14:20" },
  { label: "Report", state: "todo" as const },
];

/** Tracé : vrai itinéraire routier dans Paris (API Mapbox Directions, relevé une fois) entre deux points arbitraires — aucun lien avec les données du cas. */
export const FAKE_ROUTE = {
  site: "paris" as const,
  path: [[2.35182,48.84614],[2.35176,48.84628],[2.35172,48.8464],[2.35176,48.84669],[2.35188,48.84678],[2.35278,48.84731],[2.35323,48.84746],[2.35337,48.84755],[2.35393,48.84791],[2.35532,48.84882],[2.35553,48.84895],[2.3557,48.84906],[2.35587,48.84917],[2.35609,48.84933],[2.35632,48.84938],[2.35676,48.84941],[2.35692,48.84946],[2.357,48.84949],[2.35893,48.85007],[2.359,48.85009],[2.35906,48.85011],[2.35964,48.85029],[2.3601,48.85042],[2.3612,48.85075],[2.36128,48.85077],[2.36143,48.85083],[2.36201,48.851],[2.36225,48.85107],[2.36252,48.85116],[2.36261,48.85118],[2.36278,48.85124],[2.36309,48.85133],[2.36356,48.85147],[2.36376,48.85153],[2.36545,48.85204],[2.36554,48.85207],[2.36595,48.85219],[2.36622,48.85227],[2.36649,48.85235],[2.36684,48.85246],[2.36706,48.85252],[2.36782,48.85276],[2.36805,48.85283],[2.36836,48.85286],[2.36846,48.85299],[2.36854,48.85311],[2.3686,48.85325],[2.36868,48.8534],[2.36875,48.85346],[2.36885,48.85351],[2.36898,48.85355],[2.36913,48.85356],[2.36931,48.85354],[2.36944,48.85352],[2.36956,48.85347],[2.36968,48.85336],[2.37006,48.8533],[2.37015,48.8533],[2.37029,48.85328],[2.37046,48.85343],[2.37127,48.85424],[2.37133,48.85429],[2.37144,48.85434],[2.37183,48.85446],[2.37267,48.85476],[2.37308,48.85491],[2.37366,48.85517],[2.37406,48.85536],[2.37442,48.85552],[2.3746,48.85558],[2.37509,48.85576],[2.37528,48.85584],[2.37559,48.85596],[2.37678,48.85638],[2.37719,48.85653],[2.37777,48.85674],[2.37795,48.8568],[2.37857,48.85703],[2.37934,48.85732],[2.37968,48.85742],[2.37994,48.85761],[2.38005,48.85765],[2.38016,48.85766],[2.38026,48.85763],[2.38031,48.85763],[2.38042,48.85766],[2.38046,48.85768],[2.38051,48.85773],[2.38053,48.85778],[2.38052,48.85784],[2.38049,48.85788],[2.38044,48.85792],[2.38038,48.85795],[2.3803,48.85796],[2.3803,48.85806],[2.3801,48.85832],[2.38003,48.85841],[2.37988,48.85861],[2.37959,48.85903]] as [number, number][],
  eta: { value: "20", unit: "minutes", label: "Tech. P-03" },
};

/** Flux factice (en milliers d'euros) : site → nature → issue. Aucun lien avec les données du cas. */
export const FAKE_MONEY = {
  columns: [["Paris", "Lyon"], ["Service calls", "Contracts", "Installations"], ["Collected", "Not yet due", "Overdue"]],
  alerts: ["Overdue"],
  links: [
    { source: "Paris", target: "Service calls", value: 420 },
    { source: "Paris", target: "Contracts", value: 260 },
    { source: "Paris", target: "Installations", value: 180 },
    { source: "Lyon", target: "Service calls", value: 250 },
    { source: "Lyon", target: "Contracts", value: 90 },
    { source: "Lyon", target: "Installations", value: 110 },
    { source: "Service calls", target: "Collected", value: 480 },
    { source: "Service calls", target: "Not yet due", value: 90 },
    { source: "Service calls", target: "Overdue", value: 100 },
    { source: "Contracts", target: "Collected", value: 300 },
    { source: "Contracts", target: "Not yet due", value: 50 },
    { source: "Installations", target: "Collected", value: 190 },
    { source: "Installations", target: "Not yet due", value: 40 },
    { source: "Installations", target: "Overdue", value: 60 },
  ],
};

export const FAKE_CEO_TILES = [
  { label: "Paris margin", value: "38", unit: "%" },
  { label: "Lyon margin", value: "27", unit: "%", delta: "−3", alert: "Below target" },
  { label: "Paris, days to invoice", value: "12" },
  { label: "Lyon, days to invoice", value: "31" },
];

/** Fiche de la demande sélectionnée (maquette) : les trois étapes à ne pas confondre. */
export const FAKE_STAGES = {
  report: "Ma chambre froide ne descend plus en dessous de 8 °C depuis ce matin.",
  possibleCause: { label: "Fuite de fluide frigorigène", confidence: 0.82, note: "Suggested by the diagnostic model when the request was created." },
  confirmed: null,
};

export const FAKE_ROLES = [
  { id: "paris", label: "Paris office" },
  { id: "lyon", label: "Lyon office" },
  { id: "ceo", label: "CEO" },
];

/** Maquette R8 : la demande dont le technicien est en route (mini-carte) et celle qui a un avancement (étapes faites / total). */
export const FAKE_ON_THE_WAY = { id: "f2", title: "Tech. L-01", subtitle: "Lyon 3e", distance: { value: "2.3", unit: "km" }, eta: { value: "20", unit: "min" } };
export const FAKE_PROGRESS: Record<string, number> = { f3: 3 / 5 };

export const FAKE_FILES = [
  { id: "v1", title: "Field video", meta: "8.5 MB", kind: "video" as const },
  { id: "r1", title: "Report", meta: "2 pages", kind: "report" as const },
];

/** Réponses factices du Cerveau pour les maquettes (aucun appel réseau). Toute autre question reçoit « I don't know ». */
export const FAKE_ASK = {
  suggestions: ["Last job on this cold room?", "Why is Lyon's margin lower?"],
  coverage: { indexed: 1240, total: 1300 },
  answers: {
    "Last job on this cold room?": {
      answer: "Last visit was on 18 November: the technician found a refrigerant leak on the evaporator and recharged the circuit.",
      sources: [
        { id: "s1", type: "report", title: "Technician report", date: "2026-11-18", site: "paris", snippet: "Fuite au niveau de l'évaporateur, recharge du circuit, contrôle à prévoir sous 30 jours." },
        { id: "s2", type: "call", title: "Customer call", date: "2026-11-17", site: "paris", snippet: "La chambre froide ne descend plus en dessous de 8 °C depuis ce matin." },
        { id: "s3", type: "decision", title: "Office decision", date: "2026-11-17", site: "paris", snippet: "Demande validée, technicien envoyé le lendemain matin." },
      ],
    },
    "Why is Lyon's margin lower?": {
      answer: "Lyon invoices later and spends more per field hour: 31 days to invoice against 12 in Paris.",
      sources: [
        { id: "g1", type: "figure", title: "Days to invoice", site: "lyon", snippet: "31 days in Lyon, 12 days in Paris." },
        { id: "g2", type: "figure", title: "Margin by site", snippet: "27 % in Lyon, 38 % in Paris." },
      ],
    },
  } as Record<string, { answer: string; sources: { id: string; type: string; title: string; date?: string; site?: string; snippet: string }[] }>,
};

export const fakeAsk = (q: string) => FAKE_ASK.answers[q.trim()] ?? null;

// ───────── Console (concept du 19 déc.) : demandes et fiches FACTICES, rien ne vient des fichiers Brévane ─────────
export const FAKE_USER = { id: "demo-office", name: "Demo office" };

export const FAKE_CONSOLE_REQUESTS: ConsoleRequest[] = [
  { id: "c1", title: "Cold room not cooling", slot: "08:00 – 10:00", technician: { id: "tech-demo-1", name: "Technician One" }, client: { name: "Sample Bakery", place: "Paris 10e" }, site: "paris", fault: "cooling", status: "en_cours", route: { distance: { value: "7.5", unit: "km" }, eta: { value: "20", unit: "min" } } },
  { id: "c2", title: "Ice machine stopped", slot: "08:00 – 10:00", technician: { id: "tech-demo-2", name: "Technician Two" }, client: { name: "Sample Brasserie", place: "Paris 11e" }, site: "paris", fault: "ice", status: "planifie" },
  { id: "c3", title: "Water leak under counter", slot: "10:00 – 12:00", technician: { id: "tech-demo-3", name: "Technician Three" }, client: { name: "Sample Café", place: "Paris 3e" }, site: "paris", fault: "leak", status: "en_cours", progress: 0.86 },
  { id: "c4", title: "Display fridge icing up", slot: "14:00 – 16:00", technician: { id: "tech-demo-4", name: "Technician Four" }, client: { name: "Sample Grocery", place: "Paris 18e" }, site: "paris", fault: "cooling", status: "planifie" },
  { id: "c5", title: "Oven door not closing", slot: "16:00 – 18:00", client: { name: "Sample Canteen", place: "Paris 12e" }, site: "paris", fault: "door", status: "a_valider" },
];

export const FAKE_CONSOLE_DETAILS: Record<string, ConsoleDetail> = {
  c1: { quote: "My cold room won't go below 8 °C since this morning.", cause: "refrigerant leak", attachments: [{ id: "a1", kind: "video", title: "Field video", meta: "0:42" }] },
  c2: { quote: "The ice machine stopped during the night.", cause: "water inlet valve" },
  c3: { quote: "There is water under the counter every morning.", cause: "blocked drain", causeConfirmed: true, attachments: [{ id: "a3", kind: "photo", title: "Field photo", meta: "10:12" }] },
  c4: { quote: "The display fridge is covered in ice.", cause: "defrost heater" },
  c5: { quote: "The oven door no longer closes properly." },
};

// ───────── Cockpit et Brain (concepts du 19 déc.) : chiffres FACTICES ─────────
export const FAKE_COCKPIT: { sites: CockpitSite[]; flow: CockpitFlow; highlight: CockpitHighlight } = {
  sites: [
    { id: "paris", name: "Paris", href: "/design/bureau", metrics: [{ label: "Margin", value: "41", unit: "%", ratio: 0.41 }, { label: "Days to invoice", value: "4", compare: [{ label: "Paris", value: 4, display: "4 days" }, { label: "Lyon", value: 17, display: "17 days" }] }] },
    { id: "lyon", name: "Lyon", href: "/design/bureau", alerts: 1, metrics: [{ label: "Margin", value: "26", unit: "%", ratio: 0.26 }, { label: "Days to invoice", value: "17" }] },
  ],
  flow: {
    columns: [["Paris", "Lyon"], ["Collected", "Overdue", "Not invoiced"]],
    alerts: ["Overdue"],
    tones: { Collected: "green", Overdue: "peach", "Not invoiced": "pale" },
    links: [
      { source: "Paris", target: "Collected", value: 520 },
      { source: "Paris", target: "Overdue", value: 140 },
      { source: "Paris", target: "Not invoiced", value: 90 },
      { source: "Lyon", target: "Collected", value: 260 },
      { source: "Lyon", target: "Overdue", value: 60 },
      { source: "Lyon", target: "Not invoiced", value: 150 },
    ],
    formatValue: (v: number) => `€${Math.round(v)}k`,
  },
  highlight: { title: "Admin hours", value: "300", unit: "h", caption: "per year, potential", parts: [{ label: "Status calls", value: 170, display: "170 h" }, { label: "Intake calls", value: 130, display: "130 h" }] },
};

export const FAKE_BRAIN = {
  suggestions: ["Last repair on this cold room?", "Why is Lyon's margin lower?"],
  answers: {
    "Last repair on this cold room?": {
      title: "Fan motor replaced",
      answer: "On 19 September, the technician replaced the evaporator fan motor. The video shows ice on the coil.",
      sources: [
        { id: "b1", type: "field_media", title: "Field video", date: "2026-09-19", href: "/design/bureau" },
        { id: "b2", type: "report", title: "Repair report", date: "2026-09-19", href: "/design/bureau" },
        { id: "b3", type: "call", title: "Customer call", date: "2026-09-19", href: "/design/call" },
      ],
    },
    "Why is Lyon's margin lower?": {
      title: "Lyon invoices later",
      answer: "Lyon takes 17 days to invoice against 4 in Paris, and spends more per field hour.",
      sources: [
        { id: "g1", type: "figure", title: "Days to invoice", site: "lyon" },
        { id: "g2", type: "figure", title: "Margin by site" },
      ],
    },
  } as Record<string, { title: string; answer: string; sources: { id: string; type: string; title: string; date?: string; site?: string; href?: string }[] }>,
};
export const fakeBrain = (q: string) => FAKE_BRAIN.answers[q.trim()] ?? null;

// ───────── Map : positions FACTICES autour de Paris (aucune adresse du cas) ─────────
export const FAKE_MAP: { technicians: MapScreenTechnician[]; jobs: MapScreenJob[]; routes: MapScreenRoute[] } = {
  technicians: [
    { id: "tech-demo-1", name: "Technician One", site: "paris", lat: 48.8925, lng: 2.2369 },
    { id: "tech-demo-2", name: "Technician Two", site: "paris", lat: 48.8925, lng: 2.2369 },
    { id: "tech-demo-3", name: "Technician Three", site: "paris", lat: 48.8925, lng: 2.2369 },
    { id: "tech-demo-4", name: "Technician Four", site: "paris", lat: 48.8925, lng: 2.2369 },
  ],
  jobs: [
    { id: "c1", client: "Sample Bakery", city: "Paris 10e", site: "paris", lat: 48.8722, lng: 2.3601, issue: { icon: "cooling", label: "Cold room not cooling" }, slot: "08:00 – 10:00", technicianId: "tech-demo-1", status: "en_cours" },
    { id: "c2", client: "Sample Brasserie", city: "Paris 11e", site: "paris", lat: 48.8581, lng: 2.3802, issue: { icon: "ice", label: "Ice machine stopped" }, slot: "08:00 – 10:00", technicianId: "tech-demo-2", status: "planifie" },
    { id: "c3", client: "Sample Café", city: "Paris 3e", site: "paris", lat: 48.8635, lng: 2.3615, issue: { icon: "leak", label: "Water leak under counter" }, slot: "10:00 – 12:00", technicianId: "tech-demo-3", status: "en_cours" },
    { id: "c4", client: "Sample Grocery", city: "Paris 18e", site: "paris", lat: 48.8925, lng: 2.3444, issue: { icon: "cooling", label: "Display fridge icing up" }, slot: "14:00 – 16:00", technicianId: "tech-demo-4", status: "planifie" },
    { id: "c5", client: "Sample Canteen", city: "Paris 12e", site: "paris", lat: 48.8396, lng: 2.3876, issue: { icon: "door", label: "Oven door not closing" }, slot: "16:00 – 18:00", status: "a_valider" },
    { id: "c6", client: "Sample Hotel", city: "Paris 15e", site: "paris", lat: 48.8417, lng: 2.2925, issue: { icon: "electrical", label: "Control board fault" }, slot: "10:00 – 12:00", status: "planifie" },
  ],
  routes: [
    { jobId: "c1", technicianId: "tech-demo-1", from: { lat: 48.8925, lng: 2.2369 }, to: { lat: 48.8722, lng: 2.3601 }, distanceKm: 9.3, etaMin: 28 },
    { jobId: "c2", technicianId: "tech-demo-2", from: { lat: 48.8925, lng: 2.2369 }, to: { lat: 48.8581, lng: 2.3802 }, distanceKm: 11.2, etaMin: 34 },
    { jobId: "c3", technicianId: "tech-demo-3", from: { lat: 48.8925, lng: 2.2369 }, to: { lat: 48.8635, lng: 2.3615 }, distanceKm: 9.7, etaMin: 30 },
    { jobId: "c4", technicianId: "tech-demo-4", from: { lat: 48.8925, lng: 2.2369 }, to: { lat: 48.8925, lng: 2.3444 }, distanceKm: 7.9, etaMin: 22 },
  ],
};
