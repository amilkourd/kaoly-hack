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
