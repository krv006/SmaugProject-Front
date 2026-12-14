Developer Handoff
1. Layout & Shell Specifications
Viewport & Shell: Designed at desktop standard width with compatibility down to laptop width. Uses the approved application shell: expanded navigation sidebar, top application header with breadcrumbs, and a constrained main workspace.
Wizard Pattern: Upload, Inspect, Configure, and Review steps use a sticky top stepper (Upload → Inspect → Configure → Review) and a sticky bottom action bar (Back / Next / Start Import).
Split Workspaces: Excel sheet selection and wide preview screens use a fixed left configuration/sheet rail paired with a horizontally scrollable tabular preview area.
2. Upload Interaction (FILE-03, FILE-04)
Supported Formats & Limits: Accepts CSV, TSV, XLSX, and XLS up to the configurable server limit (200 MB default).
Single Multipart Upload: Uploads execute as a single multipart request returning a created file identifier. Client-side progress tracks the active upload stream (uploading, validating, 413 size limit exceeded, unsupported format, or network failure with Retry / Choose another file).
Not Supported: Chunked or resumable multi-part uploads are not supported in this release.
3. Inspection & Excel Multi-Sheet Behavior (FILE-05, FILE-06)
Excel Workbooks: Supports 1–50 sheets per import. Each selected sheet maintains independent header_row, skip_rows, table_name, and column settings. Empty sheets (0 rows) are visibly disabled.
Delimited Files: Exposes delimiter (auto-detected or manual comma, semicolon, tab, pipe), encoding (UTF-8, Windows-1251, Windows-1252, ISO-8859-1), header_row (0 = no header, max 1000), and skip_rows (0–100000).
Preview Cap: Inspection and live previews display up to 100 rows with explicit truncation indicators when files exceed 100 rows.
4. Column Configuration & Wide Preview (FILE-07, FILE-08)
Schema Mapping: Users can set destination table_name, edit output column name, override inferred type (number, text, date, datetime, boolean), configure date_format (DD.MM.YYYY, YYYY-MM-DD, MM/DD/YYYY), or exclude columns (skip).
Auto vs. Manual Mode: Leaving column overrides unset uses automatic type inference; manual overrides require at least 1 active (non-skipped) column before proceeding.
Validation & Wide Tables: Surfaces duplicate or invalid column names and type-parse conflicts inline; wide tables scroll horizontally with sticky identifier columns.
5. Import Lifecycle, Warnings & Failures (FILE-09–FILE-12)
Multi-Job Execution: Confirming an import dispatches 202 with one job per selected sheet (queued, running, success, failed). Multi-sheet jobs report individual per-sheet statuses cleanly.
Honest Progress: Displays indeterminate/status-driven job states without fabricated percentages or ETAs. Users can navigate away safely (Continue in background) while jobs finish.
Warnings & Recovery: Completed jobs surface structured warnings (values_not_parsed, empty_columns_dropped, extra_cells_ignored) with affected counts. Failed jobs show backend error details and offer Adjust Configuration (returning to Configure with settings preserved) or manual re-upload/re-run. No server-side job cancellation or automatic retry is assumed.
6. Imported File Detail, Replace, Append & Delete (FILE-13–FILE-15)
File Detail: Displays destination table metadata, row/column counts, column schema with types, last import job summary, and quick links to start a Visual Question or inspect in Data Explorer.
Replace & Append: Accepts a single multipart upload of the same format using preserved inspection/column configuration. Active concurrent jobs return 409 conflict feedback asking the user to wait until the running job finishes.
Schema Mismatch: Append/Replace validates incoming headers against the existing table schema, surfacing missing and extra columns explicitly and blocking incompatible operations (no automatic schema migration, column remapping, deduplication, or upsert).
Delete Confirmation: Warns that deleting an imported table may break dependent Questions and Dashboards without fabricating dependency counts or implying automatic cascade deletion; default keyboard focus sits on Cancel.
7. Permissions, Themes & Localization (FILE-01, FILE-16)
Role-Based Access:
Admin: Full organization file visibility, upload, import, replace, append, and delete across all files.
Analyst: View organization files, inspect/upload, and import, replace, append, or delete only owned files (actions on non-owned files are disabled/hidden). SQL Editor shortcuts on imported files remain gated behind database/source SQL permissions.
Viewer: No Files access (routed to standard 403 isolation).
Themes & Localization: Full Light and Dark semantic token parity (FILE-16). Designed for EN, RU, and UZ labels with DD.MM.YYYY regional date support, tabular numbers for counts/sizes/timestamps, and monospace styling for filenames, table identifiers, and sample values.
The next step in the product sequence is Phase 06.07 — Visual Query Builder when you are ready to proceed.