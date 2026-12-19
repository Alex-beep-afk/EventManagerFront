# AfroDreamz Event Manager — Front

Application React privée pour suivre les événements où AfroDreamz expose (coûts, ventes, marge, comparaison par année)
et les commandes clients. Elle consomme l'API Symfony du dépôt `EventManagerBack`.

## Stack

React 19 (React Compiler) · TypeScript · Vite · Tailwind CSS 4 · TanStack Query · React Router · Zod ·
Vitest, Testing Library et MSW · oxlint · Prettier

## Démarrage

Prérequis : Node.js, et le back lancé avec sa base MySQL (`symfony serve`).

```bash
npm install
cp .env.example .env.local
npm run dev
```

L'application est servie sur `http://localhost:5173`.

`VITE_API_URL` est l'origine du back, **sans** `/api` (par défaut `https://127.0.0.1:8000`). Les variables `VITE_*` sont
publiques dans le bundle : ne jamais y mettre de secret.

Si le navigateur refuse le certificat HTTPS local, lancer une fois `symfony server:ca:install`.

Il n'y a pas d'inscription : les comptes se créent depuis le dossier du back.

```bash
php bin/console app:user:create <email>
```

## Scripts

| Commande               | Rôle                                          |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Serveur de développement                      |
| `npm run build`        | Vérification des types et build de production |
| `npm run preview`      | Aperçu du build                               |
| `npm test`             | Tests en mode watch                           |
| `npm run test:run`     | Tests, une seule exécution                    |
| `npm run lint`         | Lint (oxlint)                                 |
| `npm run format`       | Formatage (Prettier)                          |
| `npm run format:check` | Vérification du formatage                     |

## Mise en production

`npm run build` lit l'adresse de l'API dans `.env.production` et génère `dist/`, à copier en entier (y compris le fichier
caché `.htaccess`) à la racine web du domaine. L'origine du front doit correspondre à `CORS_ALLOW_ORIGIN` côté back.

## Structure

```
src/
  app/        Assemblage : providers, routes, pages
  features/   Métier : auth, evenements, commandes
  shared/     Composants, hooks et utilitaires sans connaissance métier
  styles/     Tailwind et tokens de design
  test/       Configuration des tests, serveur MSW, fixtures
```

Les imports vont dans un seul sens, `shared` → `features` → `app`, et une feature n'en importe jamais une autre :
`npm run lint` le vérifie.
