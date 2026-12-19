# Design notes — Frost (ui-redesign)

Refonte du 19 déc. après le refus des premiers concepts (« AI slop »). Règle unique : **à côté de sa référence, chaque composant doit sembler venir du même designer.** On part d'une ZONE précise d'une référence (recadrée dans `design/references/crops/`), on en reprend structure, proportions, rayons, échelle de texte, espacements et traitement de surface ; on ne change que le contenu et la palette. Sans référence : le plus sobre possible. Dans le doute : on enlève.

Marque : `design/BRANDING.md` fait foi (produit **Frost**, assistant **Kelvin**, interface en **anglais**, données du cas en français). Thème : `packages/ui/theme.ts` (source unique, exposée en variables CSS `--k-*` par le layout racine).

## Thème clair sur glacier — et l'arbitrage sombre / clair

Les références sont majoritairement sombres, le thème demandé est clair. Arbitrage en deux lignes :
**la coque suit R2 transposée sur le glacier** (rail noir, panneaux de verre CLAIRS, encre sombre), **les cartes de contenu suivent la moitié claire de R4** ;
**les « instruments » restent sombres** comme dans leurs références : carte + trajet (R1/R3), pastille de relevé « −8 °C » (R4), bulles de Kelvin.

Palette **prélevée dans `design/assets/frost-glacier-sans-logo-4K.png`** (script `design/assets/build-backdrop.mjs`) : ciel `#accacf` (fond), glace vive `#97dadc`, crevasse `#4cb7c2` → accent `#35bcc6` (**le seul accent vivant** : en direct, trajet, étape en cours), ivoire `#f2ecda` (reflets). Encre `#111a1e`. Rouge `#dd2d37` (prélevé sur R3) réservé à l'alerte. Dégradé chaud de R5 réservé à l'argent. Paris = gris-bleu, Lyon = ocre, en texte seulement.

Fond : l'image 4K sans logo, servie en AVIF/WebP à 960 / 1600 / 2560 / 3840 px (`apps/web/public/brand/`), ancrée en bas à gauche (`GlacierBackdrop`, et `body` dans `globals.css`). L'original reste dans `design/assets/`.

Typo : titres **Bricolage Grotesque** (fichier local, licence OFL à côté), texte Geist, chiffres tabulaires, Doto (matrice de points) uniquement pour la pastille de relevé R4.

Ombres : deux seulement, légères et froides, mesurées sur R2/R4 — `--k-shadow` (cartes) et `--k-shadow-lift` (instruments sombres). Rayons par famille, pas un rayon unique : 20 px verre (R2), 32 px instruments (R1/R3), 36–40 px média (R4), pilules pour ce qui se clique (R4/R6).

## Densité (retour d'Amil, appliqué partout)

Le moins de texte possible. Pas de légende sous chaque chiffre, pas de sous-titre explicatif, pas de mention en 11 px. **Aucun code technique au premier plan** : des mots humains en anglais + une icône ; le code (`code`, `title`) n'apparaît qu'en info-bulle ou dans le détail. Si un écran paraît plein, on retire des éléments, on ne réduit pas le texte. Les mentions d'honnêteté obligatoires restent, une fois par écran, discrètes (bandeau des maquettes, « The model would approve · 82 % »).

Toujours distingués à l'écran (`DiagnosisStages`) : **Customer report** (les mots du client) / **Possible cause · …** (suggestion du modèle, avec sa confiance) / **Confirmed on site · …** (constat du technicien).

## Icônes : Hugeicons « stroke rounded », trait 1,5 px

Trois candidates rendues à côté du rail de R2 (Hugeicons, Lucide, Tabler ; Phosphor en contrôle) : le rail de R2 **est** quasiment du Hugeicons (mêmes glyphes Analytics, DashboardCircle, Key, BookOpen, Wallet), extrémités rondes et trait fin identiques ; Lucide et Tabler sont plus anguleuses et plus grasses à 22 px.
Une seule bibliothèque (`@hugeicons/react` + `@hugeicons/core-free-icons`, MIT), **une seule épaisseur** (`ICON_STROKE = 1.5`), toutes ré-exportées par `packages/ui/icons.tsx` (`IconConsole`, `IconCall`, …) : aucune page n'importe la bibliothèque directement.

## Logo

Symbole redessiné en SVG d'après l'image de marque (deux flèches décalées qui convergent + deux rayons libres, extrémités rondes, rayons inégaux), mot « frost » converti en tracés (Inter SemiBold, OFL — approximation du lettrage de l'image). `design/assets/logo/` : symbole seul et symbole + mot, en blanc et en encre ; composant `FrostLogo` ; favicon `apps/web/app/icon.svg`.

## Composant → zone de référence → ce qui est repris

Étape 1 (comparés à l'œil à leur recadrage sur `/design/composants`, colonne « Reference » | « Frost ») :

| Composant | Zone (recadrage) | Repris tel quel | Changé |
|---|---|---|---|
| **AppShell** | R2 rail + panneau (`r2-coque`, `r2-rail-haut/bas`) | rail noir 62 px, icônes seules 22 px au pas de 53 px, disque actif 42 px, panneau intérieur rayon 20, marge noire de 6 px | fond = glacier ; logo Frost en tête |
| **Panel / GlassPanel** | R2 carte verre (`r2-carte-verre`) | verre dépoli rayon 20, padding 22–24, titre 17 px + tuile d'icône sombre 30 px (`SectionHeader`) | verre clair, encre sombre |
| **KpiTile** | R3 (`r3-gros-chiffre`, `r3-widget`) | libellé 17 px, chiffre 46 px graisse 500, unité 17 px, disque d'alerte 44 px noir à anneau rouge 3 px | surface verre claire (ton `night` disponible) |
| **InterventionTimeline** | R1 (`r1-timeline`, `r1-carte-trajet`) | carte nuit rayon 32, nœuds 30 px (point 13), tirets 7/5 px, libellé 17 / sous-libellé 13, carte qui déborde à droite, ETA 20 / 13 en bas à droite | accent turquoise glacier au lieu du teal |
| **OpsMap** | R1 trajet, R3 (`r3-arrivee`) | carte éteinte, un seul tracé lumineux, curseur flèche blanc, nœud d'arrivée cerclé, gros chiffre d'arrivée en bas à gauche | vraies tuiles Mapbox (projection exacte), libellés de carte atténués |
| **ValidationBar** | R6 (`r6-barre-validation`) | trois pilules 50 px : ✕ · onde (62 px) · ✓, écarts de 10 px, icônes seules | pilules claires ; une ligne d'avis du modèle seulement s'il existe |
| **MediaCard + ReadingBadge** | R4 (`r4-carte-media`, `r4-pastille`) | photo rayon ~36 dans une carte claire à liseré de 5 px, pastille sombre 46 px rayon 13 en matrice de points, titre sous la photo | pas de carrousel |
| **StatBar / ContextChips** | R4 (`r4-barre-stats`) | une seule pilule 50 px, icône + valeur, séparations par l'espace | — |
| **SegmentedControl / Tabs / RoleSwitcher** | R4 (`r4-segmente`) | piste claire, retrait de 3 px, segment actif = pilule noire | — |

Étape 2 (pas encore refaits fidèlement ; seulement passés en clair et en anglais) : TranscriptView (R6/R7), UploadRow (R7), StatCounters (R6), NeuralNetCanvas et MoneyFlow (R5), AccuracyChart, AutomationGauge, DenseTable, PlanningGrid, CameraCaptureButton, VoiceNoteButton ; écrans `/design/ceo`, `/design/labo`, `/design/call`. L'app terrain passe en sombre et appartient à `terrain-redesign`.

## Primitives de mise en page (`@kaoly/ui`) — les pages n'écrivent aucun style

| Primitive | Props |
|---|---|
| `AppShell` | `items`, `activeId`, `onSelect`, `footerItems?`, `account?`, `homeHref?`, `backdrop?` (glacier par défaut), `children` |
| `Page` | `width?: "full" \| "narrow"` |
| `PageHeader` | `title`, `subtitle?`, `status?`, `actions?` |
| `SectionHeader` | `title`, `icon?`, `hint?` (info-bulle), `aside?` |
| `Panel` / `GlassPanel` | `tone?: "glass" \| "paper" \| "night"`, `radius?: "md" \| "lg" \| "xl"`, `padded?`, `as?`, `aria-label?` |
| `PageGrid` | `columns?: "1" \| "2" \| "3" \| "4" \| "console" \| "sidebar"` |
| `Stack` | `gap?: "sm" \| "md" \| "lg"` |
| `LinkButton` | `href`, `variant?: "primary" \| "glass" \| "quiet"`, `size?: "md" \| "lg"`, `icon?`, `trailingIcon?`, `target?`, `rel?` |
| `Tabs` | `items: {id, label, icon?, content}[]`, `value`, `onChange`, `aria-label` |
| `SegmentedControl` | `items: {id, label, icon?, hint?}[]`, `value`, `onChange`, `aria-label`, `iconOnly?`, `size?: "sm" \| "md"` |
| `BigNumber` | `label?`, `value`, `unit?`, `size?: "sm" \| "md" \| "lg"` |
| `StatBar` | `items: {icon?, value, label?, title?}[]`, `tone?: "paper" \| "glass"` |
| `DiagnosisStages` | `report?`, `possibleCause?: {label, confidence?, code?, note?}`, `confirmed?: {label, code?, note?}` |
| `Caption`, `Notice` | texte secondaire ; `Notice tone?: "muted" \| "danger"` |
| `FrostLogo`, `GlacierBackdrop` | `variant?: "full" \| "symbol"`, `size?`, `color?` · `basePath?` |

Balisage nu : `globals.css` habille `h1`, `h2`, `h3`, `p`, `dt`, `dd`, `[role=alert]` pour qu'une page sans primitive reste propre ; les primitives restent la voie normale.

---

# Idées UI/UX écran par écran (structure conservée)

> Écrit avant la refonte : la **structure** des écrans et le branchement des données restent valables ; les mentions visuelles (« noir », « teal », « tramé », « mono ») sont remplacées par la direction ci-dessus (clair, glacier, turquoise, peu de texte). Les libellés sont désormais en anglais.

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

Les props des composants sont **gelées** (ajouts optionnels seulement). Ajouts de la refonte : `InterventionRow.confidence` accepte `null` (pas de prédiction → rien d'affiché), `InterventionRow.statusLabel` / `code`, `StatusPill.label`, `KpiTile.tone` / `hint` (`period`, `hint` et `alert` passent en info-bulle), `OpsMap.sites` / `variant` / `focus`, `InterventionTimeline.aside`, `ValidationBar.tone`, `MediaCard.overlay` / `alt` / `badge.caption`. Libellé anglais d'un statut de base : `toUiStatusLabel(statut)`. Les 14 codes de panne n'ont pas de libellé officiel : on affiche des mots humains, le code reste en info-bulle (`code`). Statut base → statut affiché : `toUiStatus(statut, { valideeAt, creePar })` exporté par `@kaoly/ui` (`a_planifier` → nouveau / à valider, `planifiee` → planifié, `en_cours`, `terminee` → terminé, `en_attente_piece` / `client_absent` / `annulee` → problème). Ville : `interventions.site` (`paris` / `lyon`).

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
