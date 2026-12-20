# Compar-IT

PWA mobile-first dédiée au Score Patriote / Made in France. Scannez un produit pour auditer son capital, son siège, ses usines et trouver des alternatives françaises.

## Prérequis

- Node.js 22 ou plus
- Une clé API Google Gemini

## Installation

```bash
npm install
cp .env.example .env.local
```

Renseignez `GEMINI_API_KEY` dans `.env.local`. Cette clé reste côté serveur : elle n'est jamais injectée dans le bundle client.

## Développement

```bash
npm run dev
```

Le serveur Vite expose aussi `/api/analyze` en local pour reproduire la fonction serverless.

## Build

```bash
npm run build
```

## Déploiement Vercel

1. Importer le dépôt.
2. Ajouter la variable d'environnement `GEMINI_API_KEY` (Production, Preview et Development).
3. Déployer. Le front est servi depuis `dist/`, l'analyse Gemini passe uniquement par `/api/analyze`.
