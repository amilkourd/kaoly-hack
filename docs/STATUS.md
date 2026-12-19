# STATUS

## Vue d'ensemble (orchestrateur)

- Heure : 14h10
- Phase : P1 (design + backend + data) — contrainte annoncée par Amil à 13h53 : « on a une heure »
- Portes : P0 ☑ (14h06) · BACKEND ☐ · DESIGN ☐ · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- En ligne : https://kaoly-hack.vercel.app (public, page vide) · repo https://github.com/amilkourd/kaoly-hack · Supabase `kaoly-hack` (ref `pqyybhhtsnodylnabfqv`, Paris)
- Agents lancés à 14h07 (Opus, worktree) : `ui-designer`, `backend`, `ml-data`
- Déploiement : Vercel n'est pas branché sur GitHub (pas de connexion GitHub sur l'équipe Vercel) → production déployée par l'orchestrateur en CLI, previews par les agents en CLI
- Blocages : aucun
- Manque côté Amil : `NEXT_PUBLIC_MAPBOX_TOKEN` · identifiants LiveKit pour ce projet (la CLI `lk` pointe sur le projet `warren`) · numéro / Sandbox Vonage · nom du produit · thème du cofounder
- Décisions qui attendent Amil : lancer `web-builder` dès la porte BACKEND sans attendre la validation des maquettes (recommandé vu le temps) ?
- Prochaine action : fusionner `agent/backend` à la porte BACKEND, puis lancer `voice-agent`

## Réel / Pas encore

| Fonctionnalité | Réel (vu marcher sur l'URL / le téléphone) | Pas encore |
|---|---|---|
| Import Paris + Lyon | | |
| Galerie `/design` | | |
| Console Bureau temps réel | | |
| Cockpit CEO | | |
| Labo IA + ré-entraînement | | |
| Page caméra terrain | | |
| Agent vocal (navigateur + numéro) | | |
| WhatsApp | | |
| Anonymisation | | |
| Modèle de validation (mode ombre) | | |

## ui-designer

## backend

## ml-data

## voice-agent

## web-builder

## mobile-builder
