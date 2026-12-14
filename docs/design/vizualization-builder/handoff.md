Developer Handoff — Visualization Builder
Screen Inventory Mapping (R09 · VIZ)

VIZ-01 (Workspace & Suggested Chart, Tooltip/Expanded, Dark Theme), VIZ-02 (Type Picker), VIZ-03 (Table & Column Config), VIZ-04 (KPI & Edge States), VIZ-05 (Vertical & Horizontal Bar), VIZ-06 (Stacked Bar), VIZ-07 (Line & Area), VIZ-08 (Pie & Donut), VIZ-09 (Pivot Table), VIZ-10 (Field Mapping, Appearance, Number/Date Format, Colors), VIZ-11 (Table Conditional Formatting), VIZ-12 (Empty, Loading, Error, Incompatible Data, Outdated Schema), plus shared QST-03 / SYS-09 for persistence.
Workspace Dimensions & Settings Panel Behavior

Reuses 232px expanded / 56px collapsed sidebar (Questions active), 52px app header, and 48px Question Toolbar.
Right Visualization Settings Panel is 320px–340px wide with Data, Display, and Format tabs, collapsible for full-width chart inspection (Expanded Preview), and compatible down to 1280px.
Supported Visualization Types & Variants (Confirmed Backend Enum)

Backend enum values: table, kpi, bar, stacked_bar, line, area, pie, pivot.
Display variants stored inside visualization_settings: bar (orientation: vertical | horizontal), pie (variant: pie | donut).
Excluded: map, scatter, funnel, heatmap, combo, gauge, waterfall, sankey.
Chart Compatibility & Field Mapping Matrix

table: always compatible; requires at least 1 visible column.
kpi: requires 1 row + at least 1 numeric column; optional verified baseline column for comparison (never fabricated). Distinguishes 0 from NULL (—) and negative values.
bar / stacked_bar: category dimension + numeric measure (stacked_bar also requires a series/breakdown column or multiple numeric measures; absolute stacking only).
line / area: date/time or ordered X-axis + numeric Y-axis + optional series. Preserves missing-data gaps (connectNulls: false; never silently zero-filled).
pie (standard & donut): category + positive numeric measure, capped at 7 categories (never silently drops slices or auto-groups into "Other").
pivot: distinct row dimension + column dimension + numeric measure; performs client-side aggregation (default SUM) over fetched result rows and flags duplicate (row, col) cells.
Suggested Visualization & Versioned Settings Contract

Uses backend suggested_viz when returned, with deterministic fallback (single numeric -> kpi, date + numeric -> line, category + numeric -> bar, else -> table). Manual selection always overrides suggestion without modifying the query.
Proposed versioned visualization_settings object (version: 1): variant (vertical | horizontal | pie | donut), mapping (x, y, yMeasures, series, kpiValue, kpiCompare, pivotRow, pivotCol, pivotValue, pivotAgg), display (title, xLabel, yLabel, showLegend, legendPosition, showDataLabels, compactRows), format (numberStyle, decimals, compact, prefix, suffix, dateFormat), colors (paletteId, seriesOverrides), table (columns order/visibility/labels/alignment, conditionalRules).
Backend stores visualization_settings as an opaque JSON object alongside visualization_type; all schema/mapping validation, formatting, and ECharts option generation are frontend-owned.
Lifecycle, Persistence, Permissions & Renderer Reuse

Appearance/format changes never re-execute the query. Query edits mark the visualization Outdated while preserving compatible settings and flagging missing/renamed columns.
Save uses shared QST-03 (Save Question, Save as New, inline 422 permission/name errors) and SYS-09 unsaved-changes guard.
Permissions: Admin/Analyst can configure and save to permitted Collections; Viewer gets read-only ECharts hover tooltips and legend toggling without query/settings editing.
Shared Renderer: The ECharts + Table/KPI/Pivot renderer is decoupled from the settings panel so Saved Question view (QST-02) and Dashboard cards reuse the exact same rendering component.
Localization: Supports Uzbek Latin, Russian, and English UI labels and locale-aware number/date formatting while keeping database column identifiers raw.
Unsupported: Drill-down, cross-filtering, dashboard filter mapping, AI insights, forecasting/interpolation, 100% stacked normalization, spreadsheet formulas, and server-side table pagination.