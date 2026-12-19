# syntax=docker/dockerfile:1
# Image de l'agent vocal pour LiveKit Cloud (`lk agent create` / `lk agent deploy` depuis ce dossier).
# Autonome : ne dépend d'aucun package du monorepo.
ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-slim AS base
ENV HOME="/app"
RUN apt-get update -qq && apt-get install --no-install-recommends -y ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS build
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
RUN npx livekit-agents download-files || node -e "process.exit(0)"
COPY . .

FROM base
ARG UID=10001
RUN adduser --disabled-password --gecos "" --home "/app" --shell "/sbin/nologin" --uid "${UID}" appuser
WORKDIR /app
COPY --from=build --chown=appuser:appuser /app /app
USER appuser
ENV NODE_ENV=production
CMD [ "node", "src/main.ts", "start" ]
