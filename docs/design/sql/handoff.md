Developer Handoff — SQL Workspace & Monaco Editor
Navigation & Workspace Ownership (Confirmed UX / Shell Contract)

SQL Workspace lives under Questions (Questions active in the sidebar; no top-level SQL Editor navigation item).
Reuses the standard application header, Question Toolbar, Result Metadata Bar, and Analytical Result Table.
Supported SQL & Dialects (Confirmed Backend Contract)

Read-only SELECT and WITH ... SELECT single-statement queries only across PostgreSQL, MySQL, MariaDB, MSSQL, and Uploaded Files (only when sql permission is granted for the user's role on that source).
Row cap defaults to 10,000 (max 100,000); timeout defaults to 60s (max 300s).
Backend validation is authoritative (QUERY_NOT_ALLOWED, MULTI_STATEMENT_BLOCKED, 403 missing sql grant); client-side guardrails mirror these rules before dispatch.
Editor, Schema Browser & Autocomplete (Proposed UX Behavior on Confirmed Schema API)

Three-region layout: collapsible 256px Schema Browser, Monaco SQL Editor (Light and Dark themes), and resizable Result Pane with vertical drag divider plus focus/expand toggles.
Schema Browser supports source switching, schema/table search, column type badges, and click-to-insert qualified identifiers.
Autocomplete suggests SQL keywords, tables, and columns from the active source's schema metadata only (no AI completion).
Execution, Selection Run & Cancellation Lifecycle (Confirmed Backend Contract)

Ctrl+Enter / Cmd+Enter executes the full editor query, or Run Selection when text is highlighted.
Client generates an execution_id UUID per run. Clicking Cancel issues cancellation and enters a 202 Cancellation requested pending state until the engine confirms terminal cancelled or success (404/409 or transport abort directs the user to Query History).
Results, Error Recovery & Query History (Confirmed Backend Contract)

Results display row count, duration, Cached badge, Truncated cap indicator, and Outdated banner when SQL changes after the last run.
Errors preserve the SQL draft and surface backend error code, message, line/column marker (when provided), request ID, and recovery actions (QUERY_TIMEOUT, missing relation/column, connection failure).
Query History drawer loads the user's personal execution history (limit 1–100, newest first) with running, success, failed, cancelled, and timeout badges. Restoring loads SQL into the editor with unsaved-draft protection and never auto-executes.
Transitions, Persistence & Explicitly Excluded Features

Visual → SQL is a one-way transition that compiles the visual query into a new unsaved SQL draft while keeping the original Visual Question intact.
Save Question uses the shared Question persistence dialog (type: sql, Collection destination, Cache TTL, 422 inline validation) and the shared unsaved-changes navigation/source-switch guard.
Unsupported / Excluded: SQL template parameters, multi-statement execution, DDL/DML mutations, transaction controls, query scheduling, EXPLAIN, AI autocomplete, server-side result pagination, history deletion/sharing, and automatic SQL-to-Visual conversion.