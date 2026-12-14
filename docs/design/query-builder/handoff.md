Developer Handoff
1. Mapping to Screen Inventory & Workspace Dimensions
Covers QB-01 through QB-11 from the Screen Inventory, plus shared QST-03, QST-06, and SYS-01–SYS-14 states.
Shell & Density: Standard expanded/collapsed sidebar, application header, compact analytical controls, compact result table rows, and full compatibility down to laptop desktop width.
Shared Question Lifecycle: Establishes the reusable Question Toolbar (editable title, source badge, unsaved/draft indicator, View SQL, Save, Run), Result Metadata Bar, and Analytical Result Workspace for reuse in SQL Workspace (Phase 06.08) and Visualization Builder (Phase 06.09).
2. Source Selection & Saved Question Chaining (QB-01, QB-02)
Hierarchical Flow: Data Source → Schema → Table or View across authorized external SQL databases and imported spreadsheet tables (Uploaded Files). Preserves preselected context when launched from Data Explorer or File Import.
Saved Questions as Source: Restricted to permitted Questions sharing the same data source; SQL-backed Questions require known result_columns. Cycle/depth violations are blocked inline. Switching source warns before clearing incompatible filters/groupings.
Edge States: Includes loading skeletons, empty schema, and no-permitted-sources isolation.
3. Query Configuration Hierarchy & Guardrails (QB-03–QB-12)
Notebook Order: Data → Columns → Filters → Summarize & Group By → Sort & Limit, using progressive disclosure so optional steps stay compact until added.
Columns (QB-04): Searchable typed column selector (max 200 columns) showing semantic type and native database type. Raw column selection cannot coexist with Summarize or Group By; switching prompts confirmation rather than silently discarding configuration.
Filters & Operator Matrix (QB-05–QB-08):
Numeric / ID: eq, ne, gt, gte, lt, lte, between, in, is_null, not_null.
Text / Category: eq, ne, in, contains, starts_with, is_null, not_null, with searchable sampled values (explicitly labeled as sampled, not full DB enumeration), loading, and retry states.
Date / Datetime: between, gt, lt, last_days, last_months, this_month, this_year, is_null, not_null (DD.MM.YYYY regional formatting; no-input chips for this_month, this_year, is_null, not_null).
Boolean / Other: Boolean supports eq, ne, is_null, not_null; Other supports is_null, not_null only.
AND / OR Rules: Max 20 top-level AND conditions; supports single-level OR groups (any_of, max 20 conditions) with nested sub-groups disallowed.
Summarize & Group By (QB-09, QB-10): Max 10 aggregations (count without column; count_distinct, min, max on compatible types; sum, avg, median on numeric columns only). Max 2 Group By fields; date fields expose Day, Week, Month, Quarter, and Year granularities.
Sort & Limit (QB-11): Max 5 sort rules referencing actual query output fields (asc default or desc). Row limit accepts 1–10,000 (default 1,000), clearly framed as a result cap rather than total database rows.
4. Validation, Execution & Recovery (QB-13–QB-17)
Pre-Run & 422 Validation (QB-13): Displays inline errors directly on offending sections alongside a top jump-link summary while preserving all valid configuration.
Execution & Cancellation (QB-14): Running disables duplicate execution, tracks elapsed time (00:14) without fake percentages or ETAs, and exposes Cancel for Admins and owning Analysts. 202 cancellation shows Cancellation requested — waiting for database confirmation until the engine returns terminal cancelled or success.
Results & Outdated State (QB-15, QB-16): Collapses the builder into a compact summary bar so results lead the viewport. Displays returned row count, duration, Cached badge, truncation warning (10,000 limit), 0 rows empty state, and distinct NULL, 0, false, and "" (empty) cell formatting. Editing the query after execution triggers the outdated-results banner and disables Save until re-run.
Failure Recovery (QB-17): Surfaces QUERY_TIMEOUT (60s limit), request/execution IDs, 422 schema drift errors, and Retry Query / Narrow date range recovery without losing draft state.
5. SQL Preview, Visualization Entry, Save & Permissions (QB-18–QB-20)
Generated SQL (QB-18): Compiles read-only SQL without executing. Open Copy in SQL Editor is gated by sql source permission and warns that SQL conversion is one-way while keeping the visual draft intact.
Visualization Entry (QB-15): Provides Table / Visualize view switching and surfaces backend suggested_viz (disabled on 0 rows).
Save & Unsaved Changes (QB-19): Captures name, optional description, destination Collection (permission-filtered), and Cache TTL (null default, 0, up to 86400s), paired with unsaved-navigation confirmation.
Permissions & Localization: Admins and Analysts build/run/save per source and collection grants; Viewers have no ad hoc Query Builder access (403 isolation). Full Light/Dark parity (QB-20) and EN / RU / UZ label resilience with DD.MM.YYYY dates and tabular numerals.
6. Unsupported / Pending Contracts
Not Supported: Joins, calculated fields/custom columns, formulas, SQL parameters, nested OR groups, unlimited result sets, server-side result pagination, and automatic SQL-to-Visual conversion.
Pending Contracts: Collection tree picker (B02), chained Saved Question permission edge cases (B08), and Add to Dashboard (B01).
Ready to proceed to Phase 06.08 — SQL Workspace whenever you approve.