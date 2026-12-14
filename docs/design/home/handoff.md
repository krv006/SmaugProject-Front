Developer Handoff
Home Layout & Content Hierarchy:
Reuses the approved Application Shell (232px expanded sidebar, 52px header with Home active state, 24px main content padding) with a 1120px max-width centered content container (24px vertical section spacing) that scales cleanly down to 1280px desktop widths.
Hierarchy top-to-bottom: Page Title (+ First-Run onboarding strip when empty) → Grant-Aware Quick Actions → Accessible Dashboards grid (3 columns on Admin, 2 columns on Analyst/Viewer) → Saved Questions table (40px rows) → Permitted Collections grid (3–4 columns).
Role-Specific Content Visibility:
Admin: Full Quick Actions (New Question, New SQL Question, Data Explorer, Upload File, Connect Database, New Dashboard), all accessible Dashboards/Questions/Collections, and Administration sidebar entry.
Analyst: Same analytical actions except Connect Database and Administration are hidden; SQL action visibility follows the user's SQL capability grant (S).
Viewer: Read-only Dashboards, permitted Saved Questions, and permitted Collections only; Data Explorer, Files, Administration, and all + New / creation triggers are hidden.
Quick Action Destinations:
New Question → Visual Query Builder (QB-01)
New SQL Question → SQL Workspace (SQL-01)
Data Explorer → Data Explorer (EXP-01)
Upload File → File Import (FILE-03)
Connect Database → Engine Picker (DS-02)
New Dashboard → Create Dashboard (DBE-02)
Dashboard cards → Dashboard Viewer (DBV-01); Question rows → Saved Question Detail (QST-02); Collection cards → Collection View (COL-01).
First-Run Detection: Determined by checking whether any connected data sources, uploaded tables, or analytical content exist for the organization; never blocks navigation to authorized workspaces and requires no custom onboarding progress API.
Loading, Empty, Error & Partial Failure Behavior:
Independent Promise/query boundaries per section (Dashboards, Saved Questions, Collections) so one failing endpoint renders an inline retry card with request ID without blocking healthy sections.
Viewers with zero permitted resources see the no-access empty state without leaking collection or source names.
Light & Dark Theme Mapping: Uses the semantic Canvas, Surface, Elevated, Border, Primary, Primary Subtle, Text Primary/Secondary/Muted, and Warning/Danger tokens from the approved Design System, preserving dark primary button contrast (#0F172A foreground on #818CF8 fill).
Localization Requirements: Card titles, table cells, and collection chips use truncation (truncate with title tooltips) and balanced wrapping (text-balance) to accommodate longer Uzbek and Russian labels cleanly.
Screen Inventory Mapping:
HOME-01 (Populated Workspace): @HOME-02 — Admin Populated, @HOME-08 — Populated Home Dark
HOME-02 (First-Run Admin): @HOME-01 — Admin First Run
HOME-03 (Analyst): @HOME-03 — Analyst Populated
HOME-04 (Viewer): @HOME-04 — Viewer Populated
HOME-05 (Empty / No Access): @HOME-05 — Viewer No Accessible Content
SYS-01 / SYS-04 (Loading & Partial Error): @HOME-06 — Loading State, @HOME-07 — Partial Error & Recovery
Backend-Dependent Assumptions:
Home currently relies on standard list endpoints (sources, dashboards, questions, collections) rather than a dedicated aggregated Home endpoint, favorites API, or recent-items API.
Collection and Dashboard routes marked pending contract (COL-01, DBV-01, DBE-02) require final API confirmation before wiring live navigation.
Reusable vs. Home-Specific Components:
Reusable: Application Shell, Quick Action button/card primitives, Section Header, Empty State card, Inline Error & Retry card, Table container, Skeleton primitives.
Home-Specific: Four-step Getting Started onboarding strip and Home section composition.