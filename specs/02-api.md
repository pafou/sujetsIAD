# API REST (Node.js / Express)

Base : `/api/v1`. Format JSON. Erreurs : `{ error: string }`.

## Themes
- `GET /themes` → liste (tri par name)
- `GET /themes/:id` → détail
- `POST /themes` body `{ name, description?, color? }` → 201
- `PUT /themes/:id` body `{ name, description?, color? }` → 200
- `DELETE /themes/:id` → 204

## Sujets
- `GET /sujets?themeId=&q=` → liste (filtre optionnel thème, recherche titre/description)
- `GET /sujets/:id` → détail
- `POST /sujets` body `{ themeId, title, description? }` → 201
- `PUT /sujets/:id` body `{ themeId?, title?, description? }` → 200
- `DELETE /sujets/:id` → 204

## Santé
- `GET /health` → `{ status: "ok" }`

## Validation
- Zod sur tous les payloads. Codes HTTP standards (400/404/500).
- CORS configuré pour l'origine React.
