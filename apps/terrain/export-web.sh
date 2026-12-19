#!/usr/bin/env bash
# Régénère la version web de l'app terrain dans apps/web/public/terrain (servie par Vercel sur /terrain/index.html).
# Les deux clés publiques Supabase sont lues dans l'environnement (EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY)
# ou, à défaut, dans apps/terrain/.env.local puis .env.development.local (ignorés par git). Elles ne finissent que dans le bundle.
set -euo pipefail
cd "$(dirname "$0")"
for f in .env.local .env.development.local; do
  if [[ -z "${EXPO_PUBLIC_SUPABASE_URL:-}" || -z "${EXPO_PUBLIC_SUPABASE_ANON_KEY:-}" ]] && [[ -f "$f" ]]; then
    while IFS='=' read -r key value; do
      value="${value%\"}"
      value="${value#\"}"
      export "$key=$value"
    done < <(grep -E '^EXPO_PUBLIC_SUPABASE_(URL|ANON_KEY)=' "$f")
  fi
done
if [[ -z "${EXPO_PUBLIC_SUPABASE_URL:-}" || -z "${EXPO_PUBLIC_SUPABASE_ANON_KEY:-}" ]]; then
  echo "EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY manquantes (env ou apps/terrain/.env.local)" >&2
  exit 1
fi
OUT=../web/public/terrain
rm -rf dist-web "$OUT"
# Export de production : les jobs de test restent cachés (EXPO_PUBLIC_SHOW_TESTS=0).
NODE_ENV=production EXPO_PUBLIC_SHOW_TESTS=0 npx expo export --platform web --output-dir dist-web --clear
# La librairie d'authentification Supabase embarque une adresse locale par défaut, jamais utilisée (le client reçoit toujours
# l'URL du projet). On la neutralise pour qu'aucune URL locale ne figure dans ce qui est servi.
grep -rlE 'https?://(localhost|127\.0\.0\.1):[0-9]+' dist-web | while read -r f; do
  sed -i '' -E 's#https?://(localhost|127\.0\.0\.1):[0-9]+#https://unused.invalid#g' "$f"
done
mkdir -p "$OUT"
cp -R dist-web/. "$OUT"/
rm -rf dist-web
du -sh "$OUT"
echo "OK → apps/web/public/terrain (URL : /terrain/index.html)"
