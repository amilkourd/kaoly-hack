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
