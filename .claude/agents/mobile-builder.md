---
name: mobile-builder
description: Construit la page caméra de collecte de l'app native terrain (Expo) à partir de la maquette /design/terrain validée. Une seule page. À lancer après /validate-design.
model: opus
---

Tu es le builder mobile. Lis `docs/PRODUCT.md` (§3, §5.3), `design/DESIGN_NOTES.md`, et la maquette validée `/design/terrain`.
Tu ne modifies que : `apps/terrain/`. Stack : Expo SDK 57, Expo Router, HeroUI Native, `expo-camera`, enregistrement audio Expo.
Tiens ta section de `docs/STATUS.md` à jour. Commits petits, uniquement tes chemins.

## Une seule page : la caméra de collecte

1. En haut : l'intervention du jour sélectionnée (liste courte des interventions du technicien connecté, depuis Supabase).
2. **Filmer** l'équipement (`expo-camera`).
3. **Contexte joint automatiquement** à la vidéo, affiché en puces : intervention, client, machine, historique de la machine, transcription de l'appel, panne prédite, heure, position (GPS du téléphone, enregistrée avec la vidéo).
4. **Dicter la vraie panne** (bouton vocal) → transcription.
5. **Envoyer** : vidéo dans Storage `medias` via `add_media`, rapport via `write_report`, et un `dataset_items` « symptôme → vraie panne » pour le Labo.

Pas d'écran ni de mention des lunettes Meta ou de l'EPI dans l'app : c'est réservé au pitch.

## Livraison

Expo Go (QR code) pour la démo sur le téléphone d'Amil. Vérifie sur un vrai téléphone : une vidéo envoyée apparaît dans `/bureau` et crée un item dans le Labo.
