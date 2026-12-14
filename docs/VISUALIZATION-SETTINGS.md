# Question visualization settings

The frontend uses the existing Question create and update operations. The backend owns `viz_type`, Question identity, collection, access control, cache TTL and query execution. The frontend owns the versioned JSON object in `viz_settings`. The local OpenAPI snapshot matches `api-docs@3d725393dd7a74a4acf2026f4a22f119e01fab18`. Runtime contracts were checked against `main@f45a3786452642794b5b3291507bdf98c9fc2015`.

## Version 1

| Property  | Purpose                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------- |
| `version` | Literal `1`                                                                                               |
| `variant` | `table`, `kpi`, `vertical`, `horizontal`, `stacked_bar`, `line`, `area`, `pie`, `donut`, or `pivot`       |
| `mapping` | Category or row field `x`, numeric `measures`, optional `series`, `pivotColumn` and KPI `comparison`      |
| `display` | Title, axis headings, legend position and visibility, value and percentage labels                         |
| `format`  | Decimal precision, decimal or fraction-to-percent display, compact notation, prefix/suffix and date style |
| `colors`  | DS-07 categorical/sequential palette and individual hex overrides keyed by series identity                |
| `table`   | Ordered field records with visibility, label, alignment and optional numeric threshold highlighting       |

Both bar orientations use `bar`; both circular variants use `pie`. Other variants use their corresponding verified API enums. Field references use the raw result name and add the zero-based position for an ambiguous name. When duplicate names survive a schema change, the server provides no identity beyond the reported position and name. A unique name survives reordering. Field names are never localized.

Missing sections of a recognized v1 object receive defaults. Unknown versions, mismatched types and malformed objects produce a Table preview with explicit recovery. The original payload survives ordinary Question edits until the author replaces it. Empty legacy settings use the saved enum. The frontend validates modified settings before saving and checks the 20,000-character Python `json.dumps` limit, including ASCII escapes and separator spacing.

## Display semantics

The backend suggestion wins when compatible. The deterministic fallback is one numeric result → KPI, date with numeric measure → Line, category with numeric measure → Vertical Bar, then Table.

- Table virtualizes the returned rows and applies column settings at render time. NULL, zero, false and empty text retain distinct displays.
- KPI reads exactly one numeric column in one row. A NULL value displays as unavailable. An explicitly mapped previous-period numeric column supplies the comparison. Relative change requires a finite current value and a positive previous value.
- Bar, Line and Area map each category/series pair to one numeric value per selected measure. Repeated pairs require adjusting query grouping. Date axes sort chronologically. Explicit NULL values and absent intersections stay gaps. Other category axes preserve first appearance.
- Pie and Donut accept at most seven categories and reject duplicate categories, missing or negative values, and nonpositive totals. Zero contributes no angle.
- Pivot creates a row × column matrix of the fetched records. Duplicate cells are incompatible. No aggregation, totals, subtotals or calculated measures are introduced. The maximum width is 80 pivot value columns and the maximum matrix size is 50,000 cells. Missing intersections display as NULL.
- Cartesian charts support up to 32 series and 15,000 category/series cells. Too-large results surface a recovery state and Table remains available. Data is never sampled. Backend-truncated results retain their explicit indicator.
- Offset timestamps use Asia/Tashkent. Naive timestamps retain their wall-clock values and DATE values retain their calendar day. Number prefixes, suffixes and percentages only affect display.

The same renderer accepts columns, rows, settings, locale, resolved theme and available height. It does not call Question or execution endpoints. Existing query editors own stale-result semantics and the Save dialog. SQL selection visualization is isolated from full-query settings and cannot be saved from a selection result. The saved Question results endpoint remains available for future read-only hosts.
