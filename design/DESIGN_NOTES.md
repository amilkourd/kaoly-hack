# Design notes — Brévane 2.0 (ui-designer)

Les 7 références d'Amil (`design/references/`, reçues à 14h12) **priment** sur `docs/REFERENCES.md`.
Thème : `packages/shared/theme.ts` absent → **`packages/ui/theme.draft.ts`** (brouillon aligné sur ces 7 images).

| # | Fichier | Ce qu'on prend |
|---|---|---|
| R1 | `bureau_widget-trajet-timeline-teal.jpg` | Timeline verticale à nœuds lumineux (fait / en cours / à venir), carte quasi noire, **un seul tracé teal lumineux**, ETA en gros chiffre + unité en petit |
| R2 | `general_rail-noir-cartes-verre-fond-trame.jpg` | Coque : **rail noir d'icônes seules**, grand panneau très arrondi, **cartes en verre dépoli** posées sur une image tramée (pixels), bloc de code sombre |
| R3 | `general_widget-gros-chiffres-trace-jaune.jpg` | **Libellé gris petit + très gros chiffre + unité minuscule**, tracé jaune en dégradé, **pastille ronde rouge** pour l'alerte |
| R4 | `terrain_cartes-media-pastilles.jpg` | Grande carte média très arrondie, **pastille d'info en surimpression (« −8 °C »)**, puces pilule à icône, contrôle segmenté, carrousel de vignettes |
| R5 | `ceo_sankey-flux-sombre.jpg` | **Flux Sankey** sur noir, rubans translucides en **dégradé chaud rouge → orange → jaune → blanc**, typo minuscule |
| R6 | `terrain_carte-souvenir-refuser-voix-valider.jpg` | 3 **compteurs mono** en haut, carte empilée sur image tramée (titre + extrait), **barre de 3 actions pilule ✕ / onde vocale / ✓**, navigation pilule en bas |
| R7 | `general_upload-panneau-sombre-fond-peint.jpg` | Panneau sombre sur fond d'image, **zone de dépôt en pointillés**, ligne de fichier + barre de progression, bouton pleine largeur, palette de recherche à interrupteurs |

## Direction visuelle en 5 règles

1. **Noir profond, surfaces grises très arrondies.** Fond `#070708`, cartes `surface` (gris 8–12 %), rayons généreux : 28 px pour les cartes, pilules pour tout ce qui est cliquable. Pas de bordure dure : un filet blanc à 8 % suffit. (R1, R2, R3, R6)
2. **Le chiffre est le héros.** Libellé gris 12 px au-dessus, valeur énorme (40–56 px, chasse fixe tabulaire), unité minuscule à côté (`120 m`, `26 h`, `82 %`). Les compteurs sont en mono. (R3, R6)
3. **Un seul accent lumineux : le teal.** Il marque ce qui vit (IA, en direct, trajet, étape en cours) et il **luit** (halo). Tout le reste est en niveaux de gris. Exceptions codifiées : rouge = alerte (pastille ronde), **dégradé chaud rouge → jaune → blanc = l'argent** (flux du cockpit). (R1, R3, R5)
4. **L'image tramée et le verre pour le terrain et l'accueil.** Les médias (vidéo, photo d'équipement) sont traités en trame de points / pixels et portent des **pastilles en verre dépoli** en surimpression (« −8 °C », « 2 pannes / 12 mois »). Le verre ne sert que posé sur une image. (R2, R4, R6, R7)
5. **Un geste principal, trois au maximum.** Chaque écran a une barre d'action pilule : ✕ refuser / 🎙 dire / ✓ valider. Pas de menu caché, raccourcis clavier au bureau (R / M / V). (R6, R4)

Cohérence des sens : Paris = gris-bleu froid, Lyon = ambre (le jaune de R3, désaturé) ; statuts en niveaux de gris + une pastille de couleur, jamais de fond plein coloré.

## Concepts, composant par composant

| Composant | À quoi il ressemble | Réf. | États |
|---|---|---|---|
| **AppShell** (nouveau) | Rail noir 64 px d'icônes seules à gauche, contenu dans un grand panneau arrondi 28 px | R2 | rôle actif (icône sur pastille grise), survol = libellé en infobulle |
| **RoleSwitcher** | Contrôle segmenté pilule (comme R4) : Bureau Paris · Bureau Lyon · CEO · Technicien ; 1 clic, pas de mot de passe | R4, R6 | actif = pilule noire pleine |
| **KpiTile** | Carte noire arrondie : libellé gris, **gros chiffre + petite unité**, variation en petit, **pastille ronde rouge** si alerte | R3, R6 | normal / hausse / baisse / alerte |
| **StatCounters** (nouveau) | 3 compteurs mono alignés, libellé dessous (« 14 appels · 6 vidéos · 31 validations ») | R6 | — |
| **InterventionTimeline** (nouveau) | Fil d'une intervention : appel → diagnostic → validé → technicien en route → rapport. Ligne pointillée verticale, nœuds ronds, le nœud en cours **luit en teal** ; ETA en gros en bas | R1 | fait (blanc plein) / en cours (halo teal) / à venir (gris) |
| **InterventionRow** | Ligne dense sur fond noir : badge ville, client, panne prédite, **confiance en mono**, pastille statut ; ligne « en direct » = point teal qui pulse | R1, R3 | normal / sélectionné (filet teal à gauche) / en direct |
| **StatusPill / SiteBadge** | Pilule grise, point de couleur seul coloré | R4 | 6 statuts / Paris, Lyon |
| **ValidationBar** | **Trois pilules** : ✕ (refuser) · onde vocale (modifier en dictant) · ✓ (valider, pilule claire, la plus large) ; à droite « le modèle aurait fait : valider 82 % » en mode ombre | R6 | désactivé / avis du modèle / pas d'avis |
| **OpsMap** | Carte **éteinte** (Mapbox dark ou trame sans token), points gris, **un seul tracé teal lumineux** = le trajet du technicien sélectionné, **ETA en gros** dans le coin | R1, R3 | sans token (trame, mention explicite) / avec token / point sélectionné |
| **PlanningGrid** | Techniciens × créneaux sur noir, blocs pilules gris avec point de statut ; bloc saisi = halo teal | R1, R4 | repos / glisser / survol de dépôt |
| **DenseTable** | Table noire sans grille, en-têtes gris minuscules, chiffres mono à droite, ligne active gris clair | R3, R7 | tri / filtre / navigation clavier |
| **TranscriptView** | Bulles grises arrondies (client) / plus claires (agent) ; **actions de l'agent intercalées en lignes teal fines** « ⚡ Diagnostic prédit · 82 % » | R1, R6 | appel / WhatsApp / action |
| **MediaCard** | **Grande carte média 28 px**, image ou vidéo tramée, **pastille verre « −8 °C · relevé »** en haut, puces pilule en bas | R4, R6 | sans vidéo / vidéo / envoi en cours |
| **ContextChips** | Puces pilule verre avec icône (intervention, machine, historique, appel, heure, lieu, T°) | R4 | sur image (verre) / sur fond (gris) |
| **CameraCaptureButton** | Déclencheur rond blanc, devient carré rouge en enregistrement, chrono mono au-dessus | R4, R6 | prêt / enregistre / désactivé |
| **VoiceNoteButton** | Pilule « maintenir pour dicter » avec **onde vocale** ; enregistre = teal | R6 | repos / maintenu / désactivé |
| **UploadRow** (nouveau) | Ligne de fichier (vidéo) avec barre de progression fine + %, sous une zone pointillée | R7 | en attente / progression / envoyé |
| **NeuralNetCanvas** | Noir, neurones = points lumineux teal, **connexions = rubans translucides** (épaisseur = \|poids\|), poids positifs teal, négatifs **dégradé chaud** comme R5 ; impulsions par époque | R5, R1 | au repos / entraîne / fini |
| **AccuracyChart** | Courbe unique **en dégradé** (comme le tracé jaune R3, ici teal), aire sous la courbe très légère, gros chiffre en haut à droite | R3 | vide / en cours / seuil |
| **DatasetCounter** | StatCounters mono (R6) + étiquette « jeu de démo » quand c'est le cas | R6 | — |
| **AutomationGauge** | Barres fines grises, remplissage teal quand au-dessus du seuil, seuil = trait rouge | R3 | sous / au-dessus du seuil |
| **MoneyFlow** (nouveau, cockpit) | **Sankey** : à gauche Paris / Lyon, au milieu les postes, à droite marge / pertes ; rubans translucides en dégradé chaud ; alimenté par les vraies données du cas | R5 | survol d'un ruban = montant |

---

# Étape B — idées UI/UX écran par écran

Toutes les apps web partagent la **coque R2** (rail noir d'icônes + grand panneau arrondi) et le **RoleSwitcher visible dès l'arrivée** (R4 segmenté, aucun mot de passe). Journée de démo : **2 décembre 2026**.

## /bureau — Console Bureau

1. **Zones** : rail (R2) · en-tête (RoleSwitcher, date 2 déc., recherche ⌘K) · **colonne 1 : file unique Paris + Lyon** (InterventionRow) · **colonne 2 : la fiche sélectionnée** — InterventionTimeline (R1) en haut, panne prédite + confiance en gros (R3), ValidationBar (R6) collée en bas · **colonne 3 : OpsMap** (carte éteinte + tracé teal vers le technicien proposé par `propose_slot`, ETA en gros, R1/R3) au-dessus de la conversation (TranscriptView) / vidéo (MediaCard) en onglets (R4) · **bas pleine largeur** : PlanningGrid repliable.
2. **Geste principal** : **V = valider** l'intervention en tête de file (✓ de la ValidationBar) ; la suivante monte. Palette ⌘K inspirée du panneau de recherche R7 pour trouver un client / un technicien.
3. **Composants** : AppShell, RoleSwitcher, InterventionRow, StatusPill, SiteBadge, InterventionTimeline, ValidationBar, OpsMap, TranscriptView, MediaCard, ContextChips, PlanningGrid, KpiTile (bandeau du haut : à valider / en cours / ETA moyen).
4. **Réfs** : R2 coque, R1 timeline + tracé, R3 gros chiffres, R6 barre ✕/onde/✓, R4 onglets segmentés, R7 palette ⌘K.
5. **Ce qui bouge** : une intervention créée par l'agent (temps réel `interventions`) **glisse en haut de la file** avec le point teal « en direct » qui pulse 10 s ; la timeline allume le nœud suivant quand `agent_actions` arrive ; à la sélection, **le tracé teal se dessine** de la position du technicien jusqu'au client (une fois, 600 ms) ; validation → la ligne s'efface vers le planning où le bloc apparaît.
6. **Vide** : « Aucune demande en attente — l'agent répond aux appels » + nombre réel traité aujourd'hui. **Erreur** : bandeau rouge fin « Connexion temps réel perdue — dernière mise à jour hh:mm », la file reste lisible, boutons de validation désactivés.

## /ceo — Cockpit CEO

1. **Zones** : rail · rangée de **KpiTile Paris | Lyon côte à côte** (marge, interventions/tech/jour, délai, impayés — gros chiffres R3) · **MoneyFlow pleine largeur** (site → type de panne → facturé / impayé, R5) · à droite **journal des agents** (lignes fines, teal pour chaque action d'agent) · bas : DenseTable techniciens (marge, interventions, heures d'admin).
2. **Geste principal** : **survoler / cliquer un ruban du Sankey** → montant exact + drill-down (la DenseTable se filtre sur ce flux).
3. **Composants** : AppShell, RoleSwitcher, KpiTile, MoneyFlow, DenseTable, OpsMap (marge par zone, en option), StatCounters (« heures d'admin libérées »).
4. **Réfs** : R3 KPI, R5 Sankey, R2 coque, R6 compteurs mono.
5. **Ce qui bouge** : nouvelle ligne de journal à chaque `agent_actions` (fondu) ; compteur « heures d'admin libérées » qui s'incrémente quand une validation arrive ; rubans qui s'épaississent au rafraîchissement de la vue de flux.
6. **Vide** : « Vue de flux en préparation » (pas de faux Sankey). **Erreur** : tuile avec la requête qui a échoué, pas de chiffre affiché.

## /labo — Labo IA

1. **Zones** : rail · **NeuralNetCanvas plein cadre au centre** (fond noir, rubans R5, neurones teal R1), légendé entrée « 18 / 157 variables » et sorties = 14 codes de panne · en surimpression en haut à gauche : époque, perte, précision (mono) · colonne droite en **cartes verre** (R2) : AccuracyChart par version (80,1 % → 83,4 %), DatasetCounter « exemples collectés aujourd'hui » (StatCounters R6), AutomationGauge (mode ombre), carte « Ce que le modèle sait / ne sait pas » · bas : carte « Vision — agence automatisée » (étiquetée vision).
2. **Geste principal** : **« Ré-entraîner »** (bouton pilule clair) → le réseau s'anime pour de vrai.
3. **Composants** : NeuralNetCanvas, AccuracyChart, DatasetCounter, StatCounters, AutomationGauge, KpiTile.
4. **Réfs** : R5 rubans, R1 lueur teal, R3 gros chiffre de précision, R6 compteurs, R2 cartes verre.
5. **Ce qui bouge** : à chaque `TrainingEvent`, impulsions qui traversent le réseau, épaisseurs qui changent, point ajouté sur la courbe ; quand un `dataset_items` arrive en temps réel, le compteur fait +1 et un point lumineux entre par la gauche.
6. **Honnêteté, dit sans gêne** : « Entraîné sur l'Île-de-France (codes de panne réels). Lyon n'a pas de code de panne dans les données : le modèle prédit pour Lyon, il n'apprend pas encore de Lyon. » **Vide** : réseau gris « En attente d'un entraînement ». **Erreur** : « Entraînement interrompu à l'époque n » + dernière précision valide.

## Terrain — page caméra (une seule page mobile)

1. **Zones** (cadre téléphone) : haut — **intervention du jour** en contrôle segmenté / carrousel de vignettes (R4) · **centre : grande carte caméra très arrondie** (R4/R6) avec pastille verre « −8 °C relevé » et ContextChips en verre (machine, historique, appel, heure, lieu) · bas : barre d'action pilule — **VoiceNoteButton** (dicter la vraie panne) + **CameraCaptureButton** au centre · après enregistrement : panneau d'envoi R7 (UploadRow + bouton pleine largeur « Envoyer le rapport »).
2. **Geste principal** : **appuyer sur le déclencheur** pour filmer (un seul gros bouton), puis **maintenir pour dicter**.
3. **Composants** : RoleSwitcher (en haut, « Technicien »), MediaCard, ContextChips, CameraCaptureButton, VoiceNoteButton, UploadRow, StatCounters (3 compteurs du jour, R6).
4. **Réfs** : R4 carte média + pastille + carrousel, R6 image tramée + barre pilule + compteurs, R7 envoi.
5. **Ce qui bouge** : chrono mono en enregistrement, onde vocale animée pendant la dictée, barre de progression de l'envoi (vraie progression Storage).
6. **Vide** : « Aucune intervention aujourd'hui ». **Erreur** : caméra refusée → bouton « Autoriser la caméra » ; envoi échoué → « Réessayer », la vidéo reste sur le téléphone.

## Landing (/)

1. **Zones** : fond **image tramée** (R2) / peinte (R7) · hero à gauche : la phrase + 2 boutons pilule (**« Appeler l'agent »** clair, « Ouvrir la console » verre) · à droite : **un vrai widget du produit** en carte noire (InterventionTimeline R1 ou KpiTile R3) posé sur l'image · 3 blocs en cartes verre : Une base Paris + Lyon / Les agents absorbent l'admin / Chaque journée entraîne le modèle (chiffres réels du CLAIMS) · RoleSwitcher visible en haut à droite (accès direct, sans connexion).
2. **Geste principal** : **« Appeler l'agent »** (va sur /call).
3. **Composants** : InterventionTimeline, KpiTile, StatCounters, RoleSwitcher, DitherBackdrop.
4. **Réfs** : R2 verre sur trame, R7 panneau sombre sur fond peint, R1, R3.
5. **Ce qui bouge** : rien de décoratif ; le widget à droite est en direct (dernière intervention créée).
6. **Vide / erreur** : chiffres absents → le bloc affiche la phrase sans chiffre (jamais de chiffre en dur).

## /call — « Appeler l'agent » (direction pour voice-agent)

1. **Zones** : fond image tramée (R2) · **un panneau sombre centré** (R7) : titre « Parlez à l'agent Brévane », sous-titre « ex. : ma chambre froide ne descend plus sous 8 °C » · **un gros bouton rond** (même langage que CameraCaptureButton : blanc → rouge carré en appel) · sous le bouton : **onde vocale** + chrono mono · à droite (ou dessous sur mobile) : **TranscriptView en direct** avec les actions de l'agent en lignes teal (« Client retrouvé », « Panne prédite · 82 % », « Intervention créée ») · en fin d'appel : InterventionTimeline de l'intervention créée + lien « Voir dans la Console ».
2. **Geste principal** : **un clic sur le bouton rond** = l'appel démarre (permission micro demandée à ce moment-là, pas avant).
3. **Composants** : TranscriptView, InterventionTimeline, StatusPill, DitherBackdrop (+ bouton rond à construire dans /call ou à demander comme `CallButton`).
4. **Réfs** : R7 panneau sur fond, R6 onde vocale + barre pilule, R1 actions teal / timeline, R2 fond tramé.
5. **Ce qui bouge** : onde vocale = vrai niveau micro / voix de l'agent ; chaque action de l'agent s'insère dans la transcription au moment où elle a lieu.
6. **Vide** : « Appuyez pour parler à l'agent ». **Erreur** : micro refusé → explication + bouton « Réessayer » ; agent injoignable → « L'agent ne répond pas, réessayez » + numéro de secours s'il existe. Jamais de fausse transcription.

## Où servent les 7 références

R1 bureau (timeline + tracé), labo (lueur), call (actions teal), landing · R2 coque de toutes les apps, cartes verre du labo, fond de landing et /call · R3 KPI du cockpit et du bureau, précision du labo · R4 onglets du bureau, carte caméra + carrousel terrain, RoleSwitcher · R5 MoneyFlow du cockpit, rubans du réseau · R6 ValidationBar, barre pilule et compteurs terrain, onde vocale de /call · R7 palette ⌘K du bureau, envoi terrain, panneau de /call, landing.

---

# Branchement : données réelles → composants (pour les builders)

Les props des composants sont **gelées** à partir de 14h40 (ajouts optionnels seulement). Statut base → statut affiché : `toUiStatus(statut, { valideeAt, creePar })` exporté par `@kaoly/ui` (`a_planifier` → nouveau / à valider, `planifiee` → planifié, `en_cours`, `terminee` → terminé, `en_attente_piece` / `client_absent` / `annulee` → problème). Ville : `interventions.site` (`paris` / `lyon`).

## /bureau
| Composant | Données |
|---|---|
| InterventionRow (file) | `interventions` du jour de démo (`demo_today()` = 2 déc. 2026) + temps réel `interventions` (INSERT → `live` 10 s si `cree_par` ≠ `import`) · `client` = `clients.nom` · `equipment` = `equipements` ou `materiel_libre` (Lyon) · `predictedFault` = `panne_predite` · `confidence` = `confiance` · `status` = `toUiStatus(statut, …)` · `technician` = `techniciens` (ou `tech_initiales` Lyon) |
| InterventionTimeline | `agent_actions` où `objet_id` = l'intervention (temps réel), + `appels`, `validations`, `rapports` → étapes done / current / todo |
| ValidationBar | `onValidate/onEdit/onReject` → RPC `log_validation(objet_type 'intervention', objet_id, decision 'valide'/'modifie'/'rejete', duree_sec, role, …, p_prediction_modele)` · `model` = `validations.prediction_modele` (mode ombre) ou `null` |
| OpsMap | points = `clients.lat/lng` des interventions du jour + techniciens ; `route` = du technicien proposé au client (ligne droite à défaut d'itinéraire) ; `eta` = `trajet_min` ou `distance_km` de `propose_slot` · token `NEXT_PUBLIC_MAPBOX_TOKEN` |
| PlanningGrid | `planning` + `interventions.technicien_id / date_prevue / creneau` ; `onMove` → RPC `assign_tech` ; suggestions → RPC `propose_slot(p_intervention_id)` (technicien, créneau, distance_km, score) |
| TranscriptView | `appels.transcript` (+ `messages` WhatsApp par `intervention_id`) ; lignes « action » = `agent_actions` du même appel |
| MediaCard / ContextChips | `medias` (`storage_path`, `contexte` jsonb → puces) |
| KpiTile (bandeau) | comptes sur `interventions` du jour par `statut` / `cree_par` |

## /ceo
| Composant | Données |
|---|---|
| KpiTile Paris / Lyon | agrégats `interventions` + `factures` par `site` (requêtes dans `docs/CLAIMS.md`) |
| MoneyFlow | vue de flux du backend : site → type de panne → facturé / impayé (`columns` + `links`) |
| Journal des agents | `agent_actions` order by `created_at desc` + temps réel |
| StatCounters « heures libérées » | `validations.duree_sec` + `agent_actions` (méthode dans CLAIMS) |
| DenseTable techniciens | agrégats par `technicien_id` |

## /labo
| Composant | Données |
|---|---|
| NeuralNetCanvas | `train()` de `@kaoly/ml` → un `TrainingEvent` par époque (réseau **157 → 32 → 16 → 14**, `inputNames` / `outputNames`) |
| AccuracyChart (époques) | `TrainingEvent.valAccuracy ?? accuracy` |
| AccuracyChart (versions) | `/api/predict/runs` (`model_runs.testAccuracy`) |
| DatasetCounter / StatCounters | `/api/predict/dataset` + temps réel `dataset_items` (par `source_type`) |
| AutomationGauge | `validations` : taux d'accord `prediction_modele.decision` vs `decision`, par `objet_type` |
| Carte « sait / ne sait pas » | `Dataset.demo`, `Dataset.source` ; Lyon sans `code_panne` |

## Terrain (page caméra)
| Composant | Données |
|---|---|
| Pilules « intervention du jour » | `interventions` du technicien connecté, `date_prevue` = jour de démo |
| ContextChips | `equipements` (machine, âge), historique (`interventions` du même `equipement_id`), `appels` liés, heure, lieu (`clients.ville`) |
| CameraCaptureButton / UploadRow | vidéo → Storage `medias` puis RPC `add_media` ; `progress` = vraie progression d'upload |
| VoiceNoteButton | dictée → RPC `write_report` (`panne_constatee`, `code_panne`, `dicte = true`) |

## /call
| Composant | Données |
|---|---|
| TranscriptView | transcription LiveKit en direct + `agent_actions` de l'appel (temps réel) |
| InterventionTimeline (fin d'appel) | l'intervention créée par `create_intervention` + `/api/predict` (panne, confiance) |
