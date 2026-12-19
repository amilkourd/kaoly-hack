/**
 * English names for the 14 fault codes. The case data has no official labels: these translate
 * CODES_PANNE (@kaoly/shared), which the backend inferred from the most frequent customer reports per code.
 */
export const FAULT_NAMES: Record<string, string> = {
  "FROID-01": "Not cooling enough",
  "FROID-02": "Temperature alarm",
  "FROID-03": "Iced evaporator or fan",
  "FROID-04": "Noisy fan",
  "FROID-05": "Water leak (cooling)",
  "ELEC-01": "Won't switch on or trips",
  "GLACE-01": "Ice machine not producing",
  "GLACE-02": "Hollow ice or water",
  "EAU-01": "Water leak",
  "EAU-02": "Not draining or washing",
  "CHAUD-01": "Not heating",
  "MECA-01": "Door or seal",
  "MECA-02": "Noise or vibration",
  AUTRE: "Other",
};

export const faultName = (code: string | null | undefined): string => (code ? FAULT_NAMES[code] ?? code : "Unknown");

/** Equipment types of the case data (French), named in English on screen; the brand goes to the tooltip. */
const MACHINE_NAMES: Record<string, string> = {
  "Armoire réfrigérée": "Refrigerated cabinet",
  "Vitrine réfrigérée": "Refrigerated display case",
  "Chambre froide positive": "Cold room",
  "Chambre froide négative": "Freezer room",
  "Saladette / table réfrigérée": "Refrigerated prep table",
  "Lave-vaisselle à capot": "Hood dishwasher",
  "Machine à glaçons": "Ice machine",
  "Four mixte": "Combi oven",
  "Groupe de condensation": "Condensing unit",
  "Hotte d'extraction": "Extraction hood",
  "Fourneau / plaque": "Range and hob",
  "Cellule de refroidissement": "Blast chiller",
};

export const machineName = (type: string | null | undefined): string | null => (type ? MACHINE_NAMES[type] ?? type : null);
