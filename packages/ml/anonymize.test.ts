import { describe, expect, it } from "vitest";
import { anonymize } from "./anonymize";

/**
 * 20 textes pièges : chaque `secrets` doit disparaître, chaque `keep` (vocabulaire métier) doit rester.
 * Une seule fuite = échec.
 */
export const TRAPS: { text: string; secrets: string[]; keep?: string[] }[] = [
  { text: "Bonjour, c'est M. Dupont, la chambre froide ne descend plus, rappelez-moi au 06 12 34 56 78", secrets: ["Dupont", "06 12 34 56 78"], keep: ["chambre froide"] },
  { text: "Mme Nathalie Lefèvre au 01.45.67.89.10, vitrine qui givre", secrets: ["Lefèvre", "Nathalie", "01.45.67.89.10"], keep: ["vitrine"] },
  { text: "Joignable au +33 6 98 76 54 32 ou au 0033 1 23 45 67 89", secrets: ["6 98 76 54 32", "1 23 45 67 89"] },
  { text: "envoyez le devis à jp.martin@restaurant-lebon.fr svp", secrets: ["jp.martin@restaurant-lebon.fr", "jp.martin"] },
  { text: "mail : contact (at) brasserie-du-port (dot) com, le lave-vaisselle fuit", secrets: ["contact (at) brasserie-du-port (dot) com"], keep: ["lave-vaisselle"] },
  { text: "Intervention au 12 rue de la Paix, 75002 Paris, groupe froid HS", secrets: ["12 rue de la Paix", "75002"], keep: ["groupe froid"] },
  { text: "adresse : 3 bis avenue Jean Jaurès 69007 Lyon, machine à glaçons", secrets: ["3 bis avenue Jean Jaurès", "69007"], keep: ["machine à glaçons"] },
  { text: "Le chef Karim Benali dit que la hotte disjoncte", secrets: ["Karim", "Benali"], keep: ["hotte"] },
  { text: "Appel de Monsieur Jean-Pierre Moreau pour le four mixte", secrets: ["Jean-Pierre", "Moreau"], keep: ["four mixte"] },
  { text: "Madame Nguyen a appelé deux fois : 0612345678", secrets: ["Nguyen", "0612345678"] },
  { text: "C'est DURAND au téléphone, R404A en fuite sur la CF neg", secrets: ["DURAND"], keep: ["R404A", "CF neg"] },
  { text: "Rappeler Sophie au 07-11-22-33-44 avant 14h", secrets: ["Sophie", "07-11-22-33-44"], keep: ["14h"] },
  { text: "Livrer à 45 boulevard Haussmann puis voir Dr Lambert", secrets: ["45 boulevard Haussmann", "Lambert"] },
  { text: "le gérant (Thomas Girard, thomas.girard@gmail.com) attend le technicien", secrets: ["Thomas", "Girard", "thomas.girard@gmail.com"], keep: ["technicien"] },
  { text: "De la part de Mlle Petit, 8 place Bellecour 69002 Lyon", secrets: ["Petit", "8 place Bellecour", "69002"] },
  { text: "Fixe : 04 78 12 34 56 / portable 06 55 44 33 22, saladette en panne", secrets: ["04 78 12 34 56", "06 55 44 33 22"], keep: ["saladette"] },
  { text: "Me Rousseau, notaire, 27 quai Saint-Antoine : armoire positive bruyante", secrets: ["Rousseau", "27 quai Saint-Antoine"], keep: ["armoire positive"] },
  { text: "Je suis Fatima Haddad, la cellule de refroidissement affiche HP", secrets: ["Fatima", "Haddad"], keep: ["cellule de refroidissement", "HP"] },
  { text: "client rappelle : M. et Mme Lopez, 5 allée des Tilleuls, 92230 Gennevilliers", secrets: ["Lopez", "5 allée des Tilleuls", "92230"] },
  { text: "ticket de Julie Bernard <julie.bernard@hotel-lumiere.com> tél 0145678910", secrets: ["Julie", "Bernard", "julie.bernard@hotel-lumiere.com", "0145678910"] },
];

describe("anonymize — 20 textes pièges", () => {
  it("contient bien 20 textes", () => expect(TRAPS.length).toBe(20));
  TRAPS.forEach((t, i) => {
    it(`piège ${i + 1} : 0 fuite`, () => {
      const out = anonymize(t.text).text;
      for (const s of t.secrets) expect(out, `fuite « ${s} » dans : ${out}`).not.toContain(s);
      for (const k of t.keep ?? []) expect(out, `mot métier perdu « ${k} » dans : ${out}`).toContain(k);
    });
  });
  it("déterministe et jetons stables", () => {
    const a = anonymize(TRAPS[0].text), b = anonymize(TRAPS[0].text);
    expect(a).toEqual(b);
    expect(a.tokens["[TEL_1]"]).toBe("06 12 34 56 78");
  });
});
