# STATUS

## Vue d'ensemble (orchestrateur)

- Heure :
- Phase :
- Portes : BACKEND ☐ · DESIGN ☐ · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- Blocages :
- Décisions qui attendent Amil :
- Prochaine action :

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

**Réponse ml-data (14h12) : OUI, il y a des couples « symptôme déclaré → vraie panne ».** Paris : 29 120 interventions avec `symptome_client` + `code_panne` (15 codes) + `compte_rendu`. Lyon : 10 634 `Panne signalée` → `Observations` en texte libre, sans code. Détail : `docs/DATA_INVENTORY.md`. En base : `interventions.symptome / code_panne / compte_rendu`.

**Porte BACKEND franchie (14h20)** — vu marcher via la clé anon (`node supabase/seed/smoke-rpc.mjs`).

- Fait :
  - Inventaire `docs/DATA_INVENTORY.md`.
  - Schéma v1 en base (`supabase/migrations/20261219140000_schema_v1.sql`, `20261219141500_rls_functions_v1.sql`) : `sites`, `roles`, `app_config`, `clients`, `employes` (+ vue `techniciens`), `planning`, `equipements`, `interventions`, `factures`, `users`, `appels`, `messages`, `medias`, `rapports`, `validations`, `agent_actions`, `dataset_items`, `model_runs`.
  - Import Paris + Lyon (`node supabase/seed/import.mjs`, idempotent) — réconcilié : factures 31 663 Paris = 20 610 246,42 € HT, 9 661 Lyon = 6 131 615,54 € HT (identiques aux CSV) ; interventions 41 094 Paris (40 951 historiques après 326 doublons exacts du CSV + 143 planifiées), 12 989 Lyon (12 942 + 47) ; clients 4 152 / 1 229 ; équipements 21 778 / 6 802 ; planning 30 817 ; employés 160 (techniciens 65 Paris / 26 Lyon, chefs d'équipe inclus).
  - Géocodage clients via Base Adresse Nationale : 5 266 / 5 381 avec lat/lng (58 faux positifs hors zone annulés). Adresses fictives → précision rue approximative, commune juste. Techniciens : position de départ = agence (pas d'adresse dans les données).
  - RPC : `find_client`, `create_intervention`, `propose_slot`, `assign_tech`, `log_validation`, `write_report`, `add_media` (+ `demo_today()`, `distance_km()`). Chaque appel est journalisé dans `agent_actions`.
  - Types `packages/shared/database.types.ts` (générés : `node supabase/seed/gen-types.mjs`), client `getSupabase()` / `getServiceSupabase()`, constantes (`CODES_PANNE`, `CRENEAUX`, `ROLES`), normaliseurs + 7 tests Vitest (ont attrapé un bug de dates Lyon jj/mm/aaaa, corrigé et réimporté).
  - Realtime activé sur `interventions`, `validations`, `agent_actions`, `appels`, `messages`, `rapports`, `medias`, `dataset_items`, `model_runs`.
  - Storage : buckets publics `medias` et `models` (upload anon autorisé, démo).
- **Choix RLS (démo, pas de mur de connexion)** : lecture publique (anon) de toutes les tables ; aucune écriture directe anon (vérifié : refusée) ; les écritures passent par les RPC `security definer` ou par des routes serveur avec `getServiceSupabase()`. Comptes démo dans `users` (CEO, Bureau Paris, Bureau Lyon, 1 technicien par site) : le rôle se choisit en 1 clic côté app. Limite assumée : la clé anon étant publique, n'importe qui peut appeler les RPC (journalisées). RLS fine par rôle = pas encore.
- « Aujourd'hui » de la démo : `app_config.demo_today = 2026-12-02` (le planning du cas couvre 01→05/12/2026). `propose_slot` part de cette date par défaut.
- Pas encore : vues cockpit, `docs/CLAIMS.md`, RLS fine par rôle, tables v2 (devis, contrats, pièces, stock, appels Aircall), test de réconciliation automatisé.
- Bloqué : rien.

## ml-data

## voice-agent

## web-builder

## mobile-builder
