#!/usr/bin/env bash
# Déploie l'agent vocal sur LiveKit Cloud, sur le projet dont les identifiants sont dans .env.local (racine du repo).
# Ne s'appuie JAMAIS sur le projet par défaut de la CLI `lk` : URL / clé / secret sont passés explicitement.
# Usage : services/voice-agent/deploy.sh   (LK_REGION=eu-central par défaut)
set -euo pipefail
cd "$(dirname "$0")"
ENV_FILE="${ENV_FILE:-../../.env.local}"
set -a; source "$ENV_FILE"; set +a
: "${LIVEKIT_URL:?LIVEKIT_URL manquant dans $ENV_FILE}"
: "${LIVEKIT_API_KEY:?LIVEKIT_API_KEY manquant}"
: "${LIVEKIT_API_SECRET:?LIVEKIT_API_SECRET manquant}"
case "$LIVEKIT_URL" in *warren*) echo "Refus : LIVEKIT_URL pointe sur le projet warren" >&2; exit 1;; esac

SECRETS="$(mktemp -t brevane-agent-secrets)"
trap 'rm -f "$SECRETS"' EXIT
{
  echo "SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}"
  echo "SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}"
  echo "SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}"
  echo "PREDICT_URL=${PREDICT_URL:-https://kaoly-hack.vercel.app/api/predict}"
  [ -n "${AI_GATEWAY_API_KEY:-}" ] && echo "AI_GATEWAY_API_KEY=${AI_GATEWAY_API_KEY}"
  echo "VOICE_LLM=${VOICE_LLM:-qwen}"
  echo "VOICE_ASK_MEMORY=${VOICE_ASK_MEMORY:-0}"
} > "$SECRETS"

LK=(lk --legacy-auth --url "$LIVEKIT_URL" --api-key "$LIVEKIT_API_KEY" --api-secret "$LIVEKIT_API_SECRET" -y)
if [ -f livekit.toml ]; then
  # un seul redémarrage : secrets et nouvelle version en une commande
  "${LK[@]}" agent deploy --secrets-file "$SECRETS" .
else
  "${LK[@]}" agent create --region "${LK_REGION:-eu-central}" --secrets-file "$SECRETS" .
fi
"${LK[@]}" agent status . || true
