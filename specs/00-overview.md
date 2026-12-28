# Sujets IAD — Spécifications fonctionnelles (v1)

## Périmètre v1
Gestion des **thèmes** et des **sujets** uniquement. Les jalons, le planning et la synthèse sont hors périmètre (v2).

## Architecture 3 tiers
- **Présentation** : React (SPA) — thèmes (liste latérale), sujets (cartes par thème), recherche.
- **Métier/API** : Node.js (Express) — CRUD thèmes et sujets, validation, authentification.
- **Données** : PostgreSQL — persistance relationnelle.

## Entités
- **Theme** : id, name, description, color, createdAt, updatedAt
- **Sujet** : id, themeId (FK), title, description, createdAt, updatedAt

## Fonctionnalités v1
- Lister/créer/modifier/supprimer un thème (nom, description, couleur).
- Lister/créer/modifier/supprimer un sujet (titre, description, thème).
- Rechercher un sujet par titre ou description.
- Filtrer les sujets par thème (sélection dans la sidebar).
- Statistiques : nombre de thèmes et de sujets.

## Hors périmètre v1
Jalons, planning, synthèse, import/export JSON, impression.

## Contraintes
- UI inspirée de la charte Dassault Aviation (bleu institutionnel, biais 16,5°).
- Données multi-utilisateurs à terme (authentification en v1.1).
