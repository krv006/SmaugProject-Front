# SmaugProject-Front

Smaug is an on-premise BI frontend. Phase 01 provides the application foundation and two initialization routes.

## Local setup

Use Node.js 22.22+, 24 LTS, or 26+, and npm.

```sh
npm ci
npm run dev
```

The API base defaults to /api/v1. Copy .env.example to .env.local if you need to override it. Vite exposes this value to browsers, so keep credentials out of frontend environment files.

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
npx playwright install chromium
npm run test:e2e
```

Use npm run format to format the frontend. Production output is in dist. Serve index.html for client routes such as /unknown. The separate SmaugProject-Backend directory is an ignored, read-only reference.

See [Architecture](ARCHITECTURE.md), [MVP scope](docs/MVP-SCOPE.md), and [Agent instructions](AGENTS.md).
