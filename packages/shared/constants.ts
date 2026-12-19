export const SITES = {
  paris: { id: 'paris', nom: 'Paris / Île-de-France', agence: 'Gennevilliers' },
  lyon: { id: 'lyon', nom: 'Lyon', agence: 'Vénissieux' },
} as const;

export const CRENEAUX = ['08:00-10:00', '10:00-12:00', '13:30-15:30', '15:30-17:30'] as const;

export const ROLES = ['ceo', 'bureau_paris', 'bureau_lyon', 'technicien'] as const;
export type Role = (typeof ROLES)[number];

export const STATUTS_INTERVENTION = [
  'a_planifier', 'planifiee', 'en_cours', 'en_attente_piece', 'terminee', 'client_absent', 'annulee',
] as const;

/**
 * Les 15 codes panne présents dans interventions_idf.csv. Le cas ne fournit PAS de table de libellés :
 * ces libellés sont déduits des symptômes les plus fréquents associés à chaque code.
 */
export const CODES_PANNE: Record<string, string> = {
  'FROID-01': 'Ne descend plus en température',
  'FROID-02': 'Alarme / température qui monte',
  'FROID-03': 'Givrage de l’évaporateur / ventilateur',
  'FROID-04': 'Ventilateur bruyant',
  'FROID-05': 'Fuite d’eau (froid)',
  'ELEC-01': 'Ne s’allume plus / disjoncte',
  'GLACE-01': 'Machine à glaçons ne produit plus',
  'GLACE-02': 'Glaçons creux / eau au lieu de glace',
  'EAU-01': 'Fuite d’eau',
  'EAU-02': 'Ne vidange plus / lave mal',
  'CHAUD-01': 'Ne chauffe plus',
  'MECA-01': 'Porte / fermeture',
  'MECA-02': 'Bruit / vibrations',
  AUTRE: 'Autre',
};

/** Créneau proposé par propose_slot. */
export type CreneauPropose = {
  technicien_id: string;
  technicien_nom: string;
  specialite: 'froid' | 'cuisine' | null;
  date: string;          // 'YYYY-MM-DD'
  creneau: string;       // '08:00-10:00'
  distance_km: number | null;
  charge_jour: number;
  planning_connu: boolean;
  score: number;
};

/** Contenu de interventions.proposition (écrit par propose_and_store, lu par la Console Bureau). */
export type Proposition = CreneauPropose & {
  alternatives: CreneauPropose[];
  propose_par: string;   // 'Kelvin'
  propose_le: string;    // ISO
};

/** Codes SQLSTATE renvoyés par les RPC (error.code côté supabase-js). Messages en anglais. */
export const RPC_ERRORS = {
  P0002: 'not_found',      // client / intervention / fichier introuvable
  P0001: 'slot_unavailable', // créneau déjà pris, ou aucun créneau libre
  '22023': 'invalid_value',  // valeur invalide (resultat, type de média, proposition absente)
} as const;

/** Statuts de facture (factures.statut) et libellés anglais à afficher. */
export const FACTURE_STATUT_LABELS = {
  brouillon: 'Draft, awaiting office validation',
  emise: 'Issued',
  annulee: 'Cancelled',
} as const;

/** Une ligne de factures.lignes (facture brouillon calculée par write_report). */
export type LigneFacture = {
  code: 'deplacement' | 'main_oeuvre' | 'piece' | 'controle_etancheite';
  label: string;            // anglais, prêt à afficher : 'Travel (flat fee)', 'Labour', nom de la pièce…
  ref?: string;             // pièces
  quantite: number;
  unite?: 'h';
  prix_unitaire_ht: number;
  montant_ht: number;
  note?: string;            // anglais : 'Included in contract', 'Return visit: travel not re-billed', '62 min on site, billed per started half-hour, 1 h minimum'
  minutes_sur_site?: number;
};
