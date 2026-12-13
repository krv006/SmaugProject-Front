# Smaug frontend architecture

The frontend uses React 18, React Router and strict TypeScript on Vite. Tailwind CSS v4 and shadcn/ui provide the UI primitives. Axios handles HTTP, TanStack Query handles server state, Zustand is available for shared client state, and i18next handles localization. The approved BI dependencies cover tables and virtualization (TanStack), charts (ECharts), SQL editing (Monaco), and grid layout (React Grid Layout). Forms use React Hook Form and Zod when needed. Orval generates the typed API client.

## Layers

| Directory under src | Responsibility                                             | May import                            |
| ------------------- | ---------------------------------------------------------- | ------------------------------------- |
| app                 | Providers, router, layouts and startup composition         | pages, widgets, modules, core, shared |
| pages               | Route screens, composed from lower layers                  | widgets, modules, core, shared        |
| widgets             | Reusable application UI compositions                       | modules, core, shared                 |
| modules             | Feature-owned API calls, models, utilities and UI          | core, shared                          |
| core                | Shared business behavior and application-wide domain state | shared                                |
| shared              | Domain-independent UI and infrastructure                   | shared only                           |

Use the @/ alias for src imports and relative imports for nearby internals. Avoid circular imports and direct coupling between independent modules. Give modules and core domains a public index.ts when they have a public API. Add optional api, lib, model and ui directories as needed. Group related routes under their domain in pages and keep business logic in modules or core. Create widgets when a composite UI has a real reuse need.

A generic button belongs in shared/ui. Future session state belongs in core/auth because the application needs it across features. Future dashboard editor state belongs in its dashboard module. If the SQL editor and query builder need the same execution lifecycle, extract that behavior into core only once the common contract is clear. Core domains must be cohesive and independent of feature internals.

## Implemented foundations

The app exposes a home and fallback route with TanStack Query and Sonner configured once. Axios sends cookies and defaults to same-origin `/api/v1`. Set `VITE_API_BASE_URL` to the full API base including its version prefix when overriding it.

Run `npm run api:generate` to rebuild `src/shared/api/generated/smaug.ts` from `openapi/smaug.json`. The source revisions are recorded in `orval.config.ts`. Verify methods and paths against registered backend routes before updating the snapshot. Import operations and models from `@/shared/api`. Forward TanStack Query's signal through the final options argument, e.g. `queryFn: ({ signal }) => health({ signal })`. Cancellation stops the HTTP request. Server execution cancellation requires its own operation. Callers handle `HttpError` with status, backend code, message, details, validation errors, optional request ID, payload and cause.

Use TanStack Query for backend data and mutations, Zustand for genuinely shared client workflows, component state for local interactions, and URL parameters for shareable state. Queries and mutations default to zero retries. Queries stay fresh for 30 seconds and skip focus and reconnect refetches. Use explicit mutations for analytical execution.

Translations are bundled for Uzbek Latin (default and fallback), Russian and English. Localize new UI strings and use Asia/Tashkent and the MVP formatting conventions when date and number displays are introduced.

The build produces static files in dist. Deploy with an SPA fallback for client routes and route API requests to the configured backend. Keep fonts, JavaScript, CSS, Monaco workers and chart assets local.

## Conventions and checks

Use PascalCase for components, camelCase for functions and variables, kebab-case for files and directories, and focused suffixes such as .api.ts, .store.ts, .types.ts, .queries.ts and .schema.ts. Use Vitest and Testing Library for focused application behavior, and Playwright for browser smoke tests and future critical journeys. ESLint checks React Hooks and Prettier formats frontend files.
