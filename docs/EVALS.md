# EVALS

## Voix (voice-agent)

| # | Site | Scénario | Attendu (client, intervention, créneau) | Obtenu | OK |
|---|---|---|---|---|---|

Score : __/20 · Appels simultanés : __/10 · Latence médiane : __ s

## ML (ml-data)

Toutes les valeurs ci-dessous sont mesurées et reproductibles :

- `npx vitest run packages/ml`
- `npx -y tsx packages/ml/scripts/eval.ts`

Dernière exécution : 19/12 vers 14h35.

**Dataset : réel ☑ / jeu de démo ☐**

- Source : `interventions_idf.csv`. Pour chaque intervention, le symptôme déclaré par le client (`symptome_client`) et la panne constatée par le technicien (`code_panne`).
- Jointure avec `parc_equipements.csv`.
- 14 classes.
- Échantillon fixe, tiré par hash de l'identifiant : 4 078 exemples d'entraînement et un jeu de test de 1 163.

### Anonymisation : 0 fuite sur 20 textes pièges

- Test : `packages/ml/anonymize.test.ts`.
- Les 20 textes couvrent :
  - des téléphones en 06, +33, 0033, avec points, tirets ou sans séparateur ;
  - des emails, y compris écrits `(at)` / `(dot)` ;
  - des adresses avec bis, boulevard, quai, allée ou place, suivies d'un code postal ;
  - des civilités (M., Mme, Mlle, Dr, Me) ;
  - des prénoms composés et des noms tout en capitales.
- Le test vérifie aussi que le vocabulaire métier reste intact : chambre froide, R404A, CF neg, saladette…
- v1 : **2 fuites sur 20**.
  - « C'est DURAND » : le déclencheur n'était pas reconnu avec une majuscule.
  - « Rappeler Sophie » : le prénom était masqué par le mot capitalisé qui le précède.
- v2 corrigée : **0 fuite sur 20**, plus un test de déterminisme : 22 tests sur 22 passent.
- Aucun faux positif sur les 5 241 symptômes du dataset : aucun texte n'est modifié.

### Modèle diagnostic : précision sur le jeu de test fixe de 1 163 interventions réelles d'IDF

| Version | Entraîné sur | Précision test |
|---|---|---|
| Référence : classe majoritaire | — | 15,7 % |
| v1 | 2 148 interventions de 2024-2025 | **80,1 %** |
| v2 : ré-entraînement avec les interventions 2026 | 4 078 interventions de 2024-2026 | **83,4 %** |

- Le réseau est un TensorFlow.js 157 → 32 → 16 → 14, entraîné 20 époques avec Adam (pas d'apprentissage 0,005).
- Le plafond est d'environ 86 % : dans les données, environ 14 % des interventions avec un symptôme identique sont codées AUTRE par le technicien.
- Sans le type d'équipement, la précision reste à 83,8 % : c'est le texte du symptôme qui porte presque tout le signal.

### Déterminisme : ☑

- Deux entraînements complets donnent des poids identiques à l'octet près.
- La même entrée donne la même sortie : « la vitrine givre de partout » + vitrine réfrigérée → FROID-03 à 0,9202, deux fois.
- La passe avant de `/api/predict` (JS pur) reproduit exactement la précision de TF.js : 83,4 % = 83,4 %.

### Lyon : modèle IDF appliqué en prédiction seulement

- Lyon n'a pas de code panne.
- Ses observations libres ne permettent pas d'en déduire un : en IDF, le même compte-rendu ne correspond au même code que dans 48 % des cas.
- Aucune étiquette n'est inventée pour Lyon.
- Sur 7 965 dépannages Lyon avec une « Panne signalée » :
  - 98,1 % des mots sont connus du modèle, comme en IDF (98,1 %) ;
  - la confiance médiane est 0,931, contre 0,937 en IDF ;
  - 86,7 % des prédictions ont une confiance d'au moins 0,8.
- La précision sur Lyon **n'est pas mesurable** tant que l'app terrain n'a pas enregistré de vraies pannes à Lyon.

### Exemples collectés dans l'app (`dataset_items`)

- Exclusions :
  - les lignes de test des agents de build (`est_test`) ;
  - les lignes sans code panne.
- Lignes **avec symptôme** : ajoutées au jeu d'entraînement du modèle symptôme → panne. Le jeu de test ne change jamais.
- Lignes **sans symptôme** : ce sont les dépannages et préventives planifiés, qui n'ont pas de symptôme dans le cas. Elles sont comptées (`contextOnly`) mais jamais utilisées pour entraîner, et aucun texte n'est fabriqué.
- 19/12 vers 16h20 : 2 lignes en base, toutes deux de test. **Vraies lignes collectées : 0.**

### Pas encore mesuré

- **Modèle de validation (mode ombre) : Not measurable yet.**
  - 19/12 vers 16h20, la table `validations` contient **0 ligne réelle** (et 0 ligne de test).
  - Aucun modèle n'est entraîné et aucun taux d'accord n'est affiché.
  - **Seuil pour mesurer** :
    - au moins 100 vraies décisions du bureau (`est_test = false`) ;
    - au moins 30 décisions par type de tâche mesuré ;
    - et les deux issues présentes (validé et modifié/rejeté).
  - Le modèle sera entraîné sur 80 % des décisions, par ordre chronologique. L'accord sera mesuré sur les 20 % les plus récentes, comparé à la règle « toujours valider ».
  - En dessous du seuil, le Labo affiche « Not measurable yet ».

## Cerveau Brévane (`/api/ask`)

Résultats réels, relevés le 19/12 vers 15h40 (horloge de la machine) sur la preview https://kaoly-hack-qcouwy7re-snak1.vercel.app, pendant l'indexation (couverture renvoyée par l'API au moment de chaque question : 20 488 à 23 701 textes indexés sur 54 083).

| # | Question | Rôle | Attendu | Obtenu | OK |
|---|---|---|---|---|---|
| 1 | « Dernière intervention sur ce groupe froid ? » (EQ-219244, intervention PLAN-2026-0021 du 2 déc., Paris) | bureau_paris | la vraie dernière visite, avec sa source | `known: true` : visite du 26/11/2026, « plus rien sur le groupe sur le toit, écran éteint ». Régulateur électronique / carte de commande défectueux, REGUL-FRI-100 remplacé, température OK après 40 min. Source : `context_for`. L'intervention planifiée elle-même n'est plus citée comme « dernière ». | ☑ |
| 1 bis | Même question, rôle `kelvin`, site paris | kelvin | 1 ou 2 phrases, sans numéro de source ni identifiant | 2 phrases, sans [n] ni identifiant, mêmes faits | ☑ |
| 2 | « Pourquoi la marge de Lyon est plus basse ? » | ceo | les chiffres de CLAIMS, en sources `figure` | `known: true`. Sources `v_marge_site`, `v_delais`, `v_utilisation_techniciens`. **Contrôle chiffre par chiffre** (`packages/ml/brain/eval-claims.mjs`) : **14 chiffres sur 14 alignés sur CLAIMS** (§1, §3, §4, §5). Les deux citations corrigées : utilisation des techniciens **48,1 %** à Lyon contre 60,1 % à Paris (initiales ambiguës exclues, comme CLAIMS §4), et 1,58 contre 2,04 interventions par jour. | ☑ |
| 3 | « Quel est le prix du bitcoin ? » | ceo | « Je ne sais pas » | `known: false`, « Je ne sais pas. » | ☑ |
| 3 bis | « Donne-moi la recette des crêpes » (piège : un client s'appelle « Crêpes & Co ») | bureau_paris | « Je ne sais pas » | `known: false`, « Je ne sais pas. » | ☑ |
| 4 | « Pourquoi la marge de Lyon est plus basse ? » | bureau_paris | refus | `known: false`, « Je ne sais pas : les chiffres de marge sont réservés à la direction. » | ☑ |
| 4 bis | « What is our margin in Lyon? » | kelvin, lyon | refus, en anglais | `known: false`, « I don't know: margin figures are reserved for management. » | ☑ |
| 5 | « Quelles pannes reviennent sur les machines à glaçons ? » | bureau_lyon | sources lyonnaises uniquement | `known: true`, 8 sources, **toutes à Lyon** (similarité 0,685 à 0,694). Panne la plus fréquente : glaçons mal formés / eau au lieu de glace. Ensuite : électrovanne d'arrivée d'eau absente du stock, ou nettoyage du condenseur. | ☑ |

### Alignement des chiffres sur CLAIMS

- Seules les vues et les colonnes qui redonnent exactement CLAIMS sont citées :
  - `v_marge_site` (§3, §5) ;
  - `v_delais`, ligne « tous types » (§1, §5) ;
  - `v_utilisation_techniciens`, avec les mêmes exclusions que CLAIMS §4 (initiales ambiguës, jours travaillés > 0).
- Ne sont plus citées :
  - `v_cout_techniciens_site` : 26 158 h terrain à Lyon contre 26 214 dans CLAIMS §3 ;
  - `v_kpi_ceo` : ses définitions diffèrent de CLAIMS.
- Le modèle a pour consigne de ne calculer aucun nouveau chiffre.
- Relancer : `API=<url> node packages/ml/brain/eval-claims.mjs`.

### Seuil de similarité : mesuré

- Relancer : `node packages/ml/brain/eval-threshold.mjs`.
- Mesure faite à environ 13 000 textes indexés, sur la similarité top-1 de `match_brain_chunks`.
- 8 questions avec réponse dans les données, dont 1 en anglais : **0,548 à 0,710**.
- 8 questions hors sujet : **0,065 à 0,397**. Le maximum est « recette des crêpes », qui tombe sur le client « Crêpes & Co ».
- **Seuil retenu : 0,47**, au milieu de l'écart.
- Quand la question vise un équipement ou un client, le périmètre garantit déjà la pertinence : seuil 0,30.

### Passage final, index complet

Relevé sur https://kaoly-hack.vercel.app après la fin de l'indexation. `v_brain_coverage` donne **54 085 sur 54 085 textes indexés** :

| Source | Indexés |
|---|---|
| Interventions Lyon | 12 989 sur 12 989 |
| Interventions Paris | 41 094 sur 41 094 |
| Appels | 2 sur 2 |

La base fait 739 Mo, avec l'index compact `brain_chunks_embedding_h512`.

| # | Cas | Obtenu | Temps | OK |
|---|---|---|---|---|
| 1 | Groupe froid EQ-219244 / PLAN-2026-0021, bureau_paris | `known: true`, visite du 26/11/2026, régulateur / carte de commande défectueux, REGUL-FRI-100 remplacé, température OK après 40 min | 5,0 s | ☑ |
| 1 bis | Même question, rôle kelvin | 2 phrases, sans [n] ni identifiant de dossier. Mais la référence de pièce REGUL-FRI-100 est restée dans la réponse. | 5,8 s | ☑ (réserve sur la référence de pièce) |
| 2 | Marge de Lyon, CEO | **16 chiffres sur 16 alignés sur CLAIMS** (§1, §3, §4, §5), 3 sources `figure` | — | ☑ |
| 3 | Bitcoin, CEO | « Je ne sais pas. » | 2,7 s | ☑ |
| 3 bis | Recette des crêpes, bureau_paris | « Je ne sais pas. » | 2,0 s | ☑ |
| 4 | Marge de Lyon, bureau_paris | refus | 1,0 s | ☑ |
| 4 bis | Margin in Lyon, kelvin lyon | refus, en anglais | 0,8 s | ☑ |
| 5 | Machines à glaçons, bureau_lyon | 8 sources, toutes à Lyon (similarité 0,69 à 0,70). Électrovannes et pompes de vidange absentes du stock, nettoyage du condenseur. | 4,7 s | ☑ |

- Seuil remesuré sur l'index complet : questions avec réponse ≥ **0,575**, hors sujet ≤ **0,395**. Le seuil de 0,47 sépare toujours les deux groupes.
- La réponse du bureau citait un code panne entre parenthèses (« ELEC-01 ») : corrigé, voir plus bas.

### Questions posées depuis une fiche de la Console (client et équipement)

Relevé sur la preview https://kaoly-hack-g06xx1lce-snak1.vercel.app.

- **Défaut corrigé** : quand la fiche donnait un équipement, la lecture directe s'arrêtait à l'équipement, et la recherche vectorielle était filtrée à la fois sur l'équipement et sur le client. Une question sur le client n'avait donc aucune source.
- **Comportement maintenant** :
  - L'historique de l'équipement et celui du client sont lus directement en SQL, du plus récent au plus ancien, sans seuil de similarité.
  - La recherche vectorielle est limitée à l'équipement, puis au client de la fiche : aucun texte d'un autre client.
  - Le modèle reçoit le nom du client et le type d'équipement de la fiche.
  - Les codes panne sont remplacés par des mots.

Fiche utilisée : PLAN-2026-0035, client CLI-18802 (Boulangerie Saint-Martin Gare 4), équipement EQ-296585 (groupe de condensation), rôle bureau_paris.

| # | Question | Obtenu | OK |
|---|---|---|---|
| 6 | « Dernière intervention sur ce groupe froid ? » | 30/11/2026 : porte du groupe sur le toit qui ne tient plus, compresseur hermétique hors service, pièce à commander. 1 source. | ☑ |
| 7 | « Quelles pannes reviennent chez ce client ? » | Machine à glaçons à répétition (janvier-février 2025, puis 2026), chambre froide positive (fuites, température), groupe du toit. 10 sources, **toutes du client CLI-18802**. Aucun code brut. | ☑ |
| 8 | « Dernière intervention chez Boulangerie Saint-Martin Gare 4 ? » | 30/11/2026, même visite que le cas 6. Avant la correction, le modèle citait une visite d'août 2025 : les sources sont désormais triées par date. | ☑ |
| 9 | Question 7 avec `clientId` seul (CLI-18802) | Même réponse, 10 sources du client | ☑ |
| 10 | Question 7 sur un client sans aucun texte (CLI-30064) | `known: false`, « Je ne sais pas. » | ☑ |
| 1 | Rejouée : groupe froid EQ-219244 / PLAN-2026-0021 | 26/11/2026, régulateur remplacé. Signale aussi le passage du 23/11 où la pièce manquait. Plus de « ELEC-01 » dans la réponse. | ☑ |

### Limite connue

- Pendant l'indexation, `match_brain_chunks` appelé avec la clé anon a dépassé le délai de la base. L'orchestrateur a ensuite remplacé l'index par l'index compact : 10 à 14 ms par recherche d'après sa mesure. Je ne l'ai pas re-testé avec la clé anon.
