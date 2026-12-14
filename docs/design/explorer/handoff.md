Developer Handoff — Phase 06.05: Data Explorer
Workspace Layout & Exact Dimensions

Reuses the approved Application Shell (232px expanded / 56px collapsed sidebar, 52px top header).
Main content uses a full-width, full-height split workspace (flex-1 min-h-0 flex) compatible down to 1280px desktop viewports:
Left Explorer Panel: 264px default (240px–280px range, 240px when paired with a 340px Column Detail drawer).
Right Analytical Panel: flex-1 min-w-0 so wide tables never push the page into horizontal overflow.
Analytical Density: 32px compact controls, 32px compact table rows, 6px control radius, 8px container radius.
Explorer Panel Width & Resize Behavior

Constrained between 240px and 280px (shrink-0) with independent vertical scrolling for the schema tree and a fixed source selector + search header.
Table Sizing & Overflow Rules

Preview tables sit inside overflow-hidden cards with overflow-x-auto containers, sticky table headers, and optional sticky primary-key columns (EXPLORER-03).
Numeric values and IDs use JetBrains Mono with tabular-nums and right alignment; dates/timestamps use DD.MM.YYYY (HH:mm); long strings truncate with full-value tooltips; NULL values render as distinct monospace pill tokens.
Preview footer explicitly states the 100-row cap (Showing 100 preview rows (maximum preview limit: 100)) without fabricating total database row counts.
Schema Tree Hierarchy & Search (EXP-02)

Strict Source → Schema → Table / View → Column hierarchy with distinct icons for schemas, tables, and views (V badge).
Search filters tables and views while preserving parent schema paths and highlighting matched substrings; clearing search restores previously expanded branches.
Designed as a reusable component (SchemaBrowserTree) for the upcoming SQL Editor (SQL-01).
Source Selector

Displays only permitted sources with engine type, table count, and sync health indicator.
Data Preview & Columns Tab Behavior (EXP-01, EXP-03)

Preview tab: Read-only snapshot up to 100 rows; no inline editing, no pagination, no server-side sorting/filtering controls, and no SQL execution inside Explorer.
Columns tab: Shows ordinal position, column name, PK/FK badges, native database type, semantic type, nullability, and verified constraints/defaults. No editable descriptions, no AI summaries, and no ER diagrams.
Column Detail Drawer (EXPLORER-05)

Opens as a 340px right-hand drawer displaying schema properties, verified cached statistics (Null Count, Distinct Values, Minimum, Maximum), and sample values without speculative histograms.
Explicitly distinguishes verified 0 values from unscanned/unavailable statistics (Not scanned / —).
Permission Rules & Screen ID Mapping

Maps to EXP-01 (Workspace), EXP-02 (Searchable Schema Tree), EXP-03 (Columns & Statistics), EXP-04 (Empty/Error/Sync States), and shared SYS-05 (403 Forbidden).
Admin: Full access to permitted sources, Sync Schema, Source settings (DS-04), Open SQL (SQL-01), and New Question (QB-01).
Analyst: Read-only exploration; New Question requires B grant, Open SQL requires S grant. All source management actions (Sync Schema, Source settings) are omitted.
Viewer / Unauthorized: Data Explorer is hidden from Viewer navigation; direct URL access renders isolated SYS-05 (403) without exposing restricted source, schema, or table names.
Loading, Empty, Error & Sync States (EXP-04)

Loading: Independent skeletons for the schema tree, preview table, and column metadata strip keep the split layout stable.
Empty States: Distinct states for no permitted sources (role-aware recovery), unsynced source, empty schema, search no-results (Clear search), and 0-row tables (preserving column headers).
Partial Error: Inline timeout/error card with Retry Preview, View Columns fallback, and copyable Request ID while keeping the left schema browser interactive.
Syncing & Cached Metadata: Indeterminate sync progress (no fake percentage or ETA); sync failures preserve and display the last cached snapshot with timestamp and Retry Sync.
Light/Dark & Localization

Full semantic token parity between Light and Dark (EXPLORER-12) themes, including high-contrast primary button foregrounds and status tokens.
Supports English, Uzbek, and Russian table/view/branch names with single-line truncation and full-name tooltips.
Next Step

Ready to proceed to Phase 06.06 — File Import (FILE-*) or Visual Query Builder (QB-*) whenever you give the go-ahead.s