# Smaug agent instructions

- Treat /SmaugProject-Backend/ as a strictly read-only reference. Keep it Git ignored. Never create, edit, format, move, or delete files there, install packages there, run migrations or state-changing commands, or alter its Git configuration or metadata. Never stage, commit, or push backend files. Report tracked backend files and record issues for the backend team to address.
- Follow the dependency order app → pages → widgets → modules → core → shared. Imports may skip layers downwards. Avoid circular dependencies, upward imports, and dependencies on another module’s internals.
- Keep application composition in app, route composition in pages, composite UI in widgets, and feature-specific behavior in modules. Keep generic UI and infrastructure in shared. Add core domains when actual cross-module business requirements or application-wide domain state justify them.
- Inspect existing code first. Keep solutions simple, reuse existing code, and defer abstractions and dependencies until needed. Maintain strict TypeScript and avoid unnecessary any types.
- Follow the approved MVP scope and actual backend contracts. Use TanStack Query for server state and keep it out of Zustand. Localize UI strings and keep all runtime assets deployable offline.
- Validate changes with relevant checks and report only results observed. Commit and push only with explicit user authorization.

## Phase order

1. Frontend initialization
2. Read-only backend and API analysis
3. Product and screen inventory
4. UI/UX research
5. Stitch design system
6. Stitch page designs
7. Feature-by-feature frontend implementation
8. Testing and production readiness

Advance to later phases only with explicit approval.
