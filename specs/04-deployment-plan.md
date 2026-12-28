# Plan de déploiement par étapes

## Étape 1 — Socle données ✅
- Base PostgreSQL `sujetsiad` créée (tables `themes`, `sujets`, extension `uuid-ossp`).
- Commande inspection : `psql -U $(whoami) -d sujetsiad -c "\dt"`

## Étape 2 — Backend ✅
- Node.js + Express + TypeScript + pg + Zod.
- Routes : `/api/v1/themes`, `/api/v1/sujets` (CRUD complet), `/api/v1/health`.
- Tests d'intégration (vitest + supertest) : 2/2 passés.
- `npm run typecheck` OK, `npm run build` OK.

## Étape 3 — Frontend ✅
- Vite + React 18 + TypeScript + React Query + Axios.
- UI charte Dassault Aviation (thèmes sidebar, sujets grid, recherche, dialogues).
- `npm run build` OK.

## Étape 4 — Intégration (prête)
- `docker-compose.yml` : postgres + api + web.
- Dockerfiles server et client créés.
- CI GitHub Actions (`.github/workflows/ci.yml`) : install, typecheck, build, tests.
- À faire : `docker compose up` local (docker non disponible sur cette machine).

## Étape 5 — Déploiement (à faire)
- Déploiement staging puis production.
- Migrations automatiques au démarrage (à ajouter).
- Monitoring / logs.

## Étape 6 — Évolutions (v2, hors périmètre v1)
- Jalons, planning, synthèse.
- Authentification multi-utilisateurs.
- Import/export.
