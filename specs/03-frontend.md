# Frontend (React)

## Stack
Vite + React 18 + TypeScript. Tailwind ou CSS variables pour la charte. React Query pour le data fetching. React Router (une vue principale).

## Pages / composants
- `App` : layout header + hero + sidebar + main.
- `ThemeSidebar` : liste des thèmes, bouton ajout, sélection active, compteur sujets.
- `ThemeDialog` : création/édition/suppression thème (nom, description, couleur).
- `SujetGrid` : cartes par thème (regroupement), actions éditer/supprimer.
- `SujetDialog` : création/édition sujet (titre, description, thème).
- `SearchBar` : recherche live.
- `Stats` : compteurs thèmes/sujets.

## État
- Server state via React Query (queries/mutations).
- UI state local (thème sélectionné, recherche).

## Contrat API
Consomme `/api/v1/*` via fetch/axios. Base URL configurable par env `VITE_API_URL`.
