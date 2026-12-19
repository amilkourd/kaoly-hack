# DATA_INVENTORY — données du cas Brévane (agent backend, 19/12 14h10)

Source : `data/` (export du 2026-12-01, historique 2024-12-01 → 2026-11-30, planning actif 1er → 5 déc. 2026).
Comptes calculés avec `examples/load_data.py` (stdlib Python) ; ils seront re-vérifiés en SQL après import (`docs/CLAIMS.md`).

## Réponse pour ml-data : y a-t-il des couples « symptôme déclaré → vraie panne » ?

**OUI.**

- **Paris (`interventions_idf.csv`)** : 41 277 interventions ; `symptome_client` (texte libre du client) rempli sur 33 573 ; `code_panne` (taxonomie de 15 codes) rempli sur 29 120, **toujours avec un symptôme** → **29 120 couples étiquetés « symptôme → code_panne »**, plus le `compte_rendu` du technicien (texte : pièce changée, réf. pièce).
  - Codes : `AUTRE` 4 400, `ELEC-01` 3 366, `FROID-01` 2 315, `FROID-02` 2 307, `FROID-04` 2 272, `MECA-01` 2 247, `FROID-03` 2 229, `FROID-05` 2 097, `GLACE-01` 1 817, `GLACE-02` 1 699, `EAU-02` 1 176, `EAU-01` 1 097, `CHAUD-01` 1 072, `MECA-02` 1 026. (Libellés des codes : à lire dans `data/documents/procedure_depannage_2019.md` ; pas de table de codes.)
  - Exemple : « la hotte ne s'allume plus, disjoncte » → `ELEC-01`, « condensateur de démarrage HS, réf CONDO-UNI-135… ».
- **Lyon (`interventions_lyon.csv`)** : 12 942 bons ; `Panne signalée` remplie sur 10 634 ; **pas de code panne**, seulement `Observations` en texte libre (12 942, dont ~4 500 citent une réf. pièce). → couples « symptôme → texte libre », étiquetables par LLM/règles, pas directement.
- Attention : beaucoup de comptes rendus sont des phrases-types répétées (« Dégivrage manuel + réglage régulateur, fonctionne. Surveiller. ») y compris sur des symptômes sans rapport → bruit d'étiquetage à signaler dans les évals.
- En base : `interventions.symptome`, `interventions.code_panne`, `interventions.compte_rendu` (Paris + Lyon, même colonnes).

## Fichiers (20 tables + documents)

| Fichier | Site | Format | Lignes | Clé | Importé en v1 |
|---|---|---|---|---|---|
| `crm/clients_idf_sellsy.csv` | Paris | `,` | 4 152 | `CLI-xxxxx` | `clients` |
| `crm/clients_lyon_ebp.csv` | Lyon | `;` BOM | 1 229 | `411LYxxxx` | `clients` |
| `parc/parc_equipements.csv` | les 2 (`agence`) | `,` | 28 580 | `EQ-xxxxxx` | `equipements` |
| `rh/salaries.csv` | les 2 (`site`) | `,` | 160 | `Exxx` | `employes` + `techniciens` (vue) |
| `rh/planning_techniciens.csv` | les 2 | `,` | 30 817 | date+matricule | `planning` |
| `interventions/interventions_idf.csv` | Paris | `,` | 41 277 | `INT-IDF-…` | `interventions` |
| `interventions/interventions_lyon.csv` | Lyon | `;` BOM | 12 942 | `LYyy-nnnn` | `interventions` |
| `interventions/interventions_planifiees.csv` | les 2 | `,` | 190 | `PLAN-2026-…` | `interventions` (statut planifiee/en_cours/en_attente_piece) |
| `finance/factures_idf_sage.csv` | Paris | `,` | 31 663 | `FA…` | `factures` |
| `finance/factures_lyon_ebp.csv` | Lyon | `;` BOM | 9 661 | `LY-F…` | `factures` |
| `interventions/pieces_utilisees.csv` | les 2 | `,` | 9 128 | — | v2 |
| `commerce/devis.csv` | les 2 | `,` | 4 864 | `DEV…` | v2 |
| `contrats/contrats_maintenance.csv` | les 2 | `,` | 1 675 | `CT-…` | v2 |
| `stock/catalogue_pieces.csv` | — | `,` | 571 | ref | v2 |
| `stock/stock_magasins.csv`, `stock_vehicules.csv` | — | `,` | 571 / 2 480 | ref | v2 |
| `stock/garanties_constructeur.csv` | — | `,` | 84 | — | v2 |
| `telephonie/appels_aircall.csv` | — | `,` | voir SCHEMA | — | v2 |
| `messagerie/courriels.jsonl` | — | jsonl | 37 462 | — | non (pièces jointes = noms seulement, aucun binaire) |
| `messagerie/teams.jsonl` | — | jsonl | 10 830 | — | non |

## Écarts Paris vs Lyon (ce que l'import normalise)

| Sujet | Paris | Lyon | Normalisation |
|---|---|---|---|
| CSV | `,` UTF-8 | `;` UTF-8 BOM | lecteur unique |
| Nombres | `1140.0` | `1 140,00` | `parseFrenchNumber` |
| Dates | ISO `2024-12-02 08:20` | `02/12/24` **et** `02/12/2024` mélangés (31 % en 2 chiffres) | `parseFrDate` (yy → 20yy) |
| Durée | `duree_sur_site_min` + `trajet_min` | `Durée` = `1h16` ou `58` (minutes), pas de trajet | minutes entières, trajet nul à Lyon |
| Technicien | `E071` | initiales 3 lettres `RMA` (**non uniques**) | mappées vers `Exxx` des techs Vénissieux ; **`LMA` (E092/E097) et `DDE` (E094/E101) ambigus → `technicien_id` nul, `tech_initiales` gardé** |
| Équipement | `EQ-xxxxxx` (2 480 vides) | `EQ-…` sur 6 964 bons, sinon texte libre (« la plonge comptoir ») | `equipement_id` si `EQ-`, sinon `materiel_libre` |
| Type | `depannage/revisite/preventive/controle_etancheite/installation/visite_devis` | `DEP/RETOUR/PREV/CTRL FLUIDE/INSTAL/VISITE` | vocabulaire Paris |
| Statut | `terminee/client_absent/annulee` | `TERMINEE/CLIENT ABSENT/ANNULEE` | vocabulaire Paris |
| Résultat | `resolu/piece_a_commander/...` | `piece a commander` (espaces) | vocabulaire Paris |
| Canal | `telephone/email/whatsapp/interne/commercial/portail` | `TEL/MAIL/WhatsApp/COMM/WEB` ; **4 577 vides (35 %)** | vocabulaire Paris, vide → nul |
| Priorité | toujours remplie | **3 911 vides (30 %)** | nul |
| Code panne | 15 codes | aucun | nul à Lyon |
| Rapport | `app` 32 652 / `papier` 8 625 | 100 % papier ressaisi (`Saisi le`, **8 jours de délai médian**) | `rapport = 'papier'` à Lyon |
| Clients | Sellsy, segment, contact, email | EBP, `Catégorie` en MAJUSCULES, SIRET avec espaces (96 vides), encours | SIRET sans espaces ; **37 SIRET présents dans les deux CRM** (doublons inter-agences) ; 53 SIRET en double dans un même CRM (90 fiches en trop) ; 124 fiches sans SIRET |
| Factures | `nature` minuscules, TVA séparée | MAJUSCULES, pas de TVA (HT/TTC) | `tva = ttc - ht` à Lyon |
| Charge fluide | `12.34` | `2,41` (virgule) dans le même fichier parc | `parseFrenchNumber` |

## Chiffres parlants pour le CEO (provisoires — les chiffres qui font foi sont dans `CLAIMS.md`, avec leur requête)

1. CA facturé HT sur 2 ans : Paris **20,61 M€** (31 663 factures), Lyon **6,13 M€** (9 661).
2. Interventions sur 2 ans : Paris 41 277, Lyon 12 942 ; techniciens terrain : 65 Gennevilliers, 26 Vénissieux (frigoristes, cuisine, monteurs, chefs d'équipe).
3. Revisites : 8 479 Paris (20,5 %), 2 710 « RETOUR » Lyon (20,9 %) → 1 intervention sur 5 est un retour.
4. `piece_a_commander` : 6 413 Paris + 2 054 Lyon → la bonne pièce n'était pas dans le véhicule.
5. Rapports papier : 8 625 Paris (21 %) et 100 % à Lyon, ressaisis avec 8 jours de délai médian.
6. Lyon : 35 % des bons sans canal, 46 % sans équipement identifié, 30 % sans priorité, 2 techniciens indiscernables par leurs initiales.
7. Trajet moyen Paris 48 min pour 86 min sur site (36 % du temps terrain en route).
8. Interventions terminées sans facture liée par n° : 11 752 Paris / 5 618 Lyon (**à qualifier** : une partie est sous contrat, donc non facturée à l'acte — ne pas annoncer comme « fuite de CA » sans filtre contrat).
9. Factures impayées (sans date de règlement) : 2 875 Paris, 897 Lyon.
10. Clients absents : 1 012 Paris + 300 Lyon déplacements perdus.

## Planning actif (1er → 5 déc. 2026)

190 interventions planifiées (143 Gennevilliers, 47 Vénissieux ; 131 `planifiee`, 43 `en_attente_piece`, 16 `en_cours`), créneaux 08:00-10:00 / 10:00-12:00 / 13:30-15:30 / 15:30-17:30, techniciens en `Exxx` sur les deux sites. Planning RH : 235 jours travaillés, 19 congés, 5 formations, 3 maladies sur la fenêtre.

## Réconciliation automatisée (import ↔ `data/`)

`npx vitest run supabase/tests/reconcile.test.ts` (inclus dans `npm test` ; se saute sans `.env.local`). Les CSV sont relus avec un parseur minimal indépendant de l'import puis comparés à la base en ligne. **Résultat du 19/12 à 15h20 : 5/5 verts.**

| Contrôle | Paris | Lyon |
|---|---|---|
| Factures : nombre, total HT et total TTC au centime | 31 663 · 20 610 246,42 € HT | 9 661 · 6 131 615,54 € HT |
| Interventions historiques (1 ligne par identifiant) | 40 951 (= 41 277 lignes − 326 doublons exacts) | 12 942 |
| Interventions planifiées 01→05/12 | 143 | 47 |
| Somme des durées Lyon (« 1h16 » / « 58 » → minutes) | — | identique |
| Clients / équipements | 4 152 / 21 778 | 1 229 / 6 802 |
| Contrats : nombre et total annuel HT | identiques | identiques |
| Planning, salariés, pièces utilisées (lignes + quantités), appels Aircall, catalogue pièces | identiques | identiques |
