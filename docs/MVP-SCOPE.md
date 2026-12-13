# Smaug MVP scope

### Product objective

Enable users to connect a SQL database or spreadsheet, create a question, visualize its results, and assemble a dashboard within approximately 10 minutes.

Target customers:

- Manufacturing companies.
- Distribution companies.
- Medium-sized businesses.
- Financial analytics departments in later stages.

The MVP success criterion is at least one real customer opening a dashboard built from their own data every week for four consecutive weeks.

### Data sources

- PostgreSQL 12+.
- MySQL 8 / MariaDB 10.5+.
- MSSQL 2016+.
- Database connection forms.
- Connection testing and meaningful errors.
- Read-only permission warnings.
- SSL configuration.
- Optional SSH tunnel.
- Configurable timeout, row limits, and connection pool.
- Schema synchronization.
- Manual synchronization.
- Schema, table, view, and column browser.
- First 100 rows preview.
- Column statistics.
- Semantic column types.
- Cached category values.

### File management

- CSV, TSV, XLSX, XLS.
- Configurable default maximum file size of 200 MB.
- Drag-and-drop upload.
- Chunked upload and progress.
- Excel sheet selection.
- File preview.
- Header row configuration.
- CSV delimiter and encoding configuration.
- Column names and types.
- Date format configuration.
- Excluded columns.
- Background import jobs.
- Import warnings and result summary.
- Replace and append operations.
- Schema mismatch handling.
- Uploaded file deletion and missing-source states.

### Visual Query Builder

- Source and table selection.
- Uploaded file or saved-question selection where supported.
- Type-aware filter operators.
- AND filters and one-level OR groups.
- Multiple aggregations.
- Count, count distinct, sum, average, min, max, median.
- Grouping by one or two columns.
- Date grouping.
- Sorting.
- Row limits.
- Query execution.
- Result preview.
- Generated SQL preview.
- Transfer generated SQL into the SQL editor.

### SQL Editor

- Monaco Editor.
- SQL syntax highlighting.
- Schema-based autocomplete.
- Schema browser.
- Column insertion.
- Ctrl+Enter execution.
- Selected SQL execution.
- Result table.
- Execution duration and row count.
- Query cancellation.
- Last 100 queries per user.
- Read-only query restrictions.
- Query timeout and row limits.

### Questions and visualizations

A saved Question contains the query definition and its visualization configuration.

Supported visualization types:

- Table.
- KPI.
- Vertical and horizontal bar.
- Stacked bar.
- Line.
- Area.
- Pie and donut.
- Pivot table.

Visualization requirements:

- Automatic chart selection.
- Manual chart selection.
- Axis mapping.
- Series configuration.
- Axis labels.
- Legend settings.
- Number formatting.
- Currency and percentage formatting.
- Color palettes.
- Per-series colors.
- Table column ordering and visibility.
- Conditional table formatting.

### Dashboards

- 12-column grid layout.
- Drag-and-drop cards.
- Resizable cards.
- Visualization cards.
- Markdown text cards.
- View and edit modes.
- Global date filters.
- Category filters.
- Numeric range filters.
- Filter-to-card mappings.
- URL-based filter state.
- Auto-refresh: disabled, 1, 5, 15, or 60 minutes.
- Independent card loading.
- Independent card error handling.
- Parallel card requests.
- CSV and XLSX result export.

### Collections and search

- Nested collections.
- Personal collections.
- Shared collections.
- Saved questions and dashboards.
- Name-based search.
- Collection-level permissions.

### Authentication and administration

- Initial administrator setup.
- Login and logout.
- Access and refresh token flow according to actual backend contracts.
- Admin-managed password reset.
- Users and groups.
- Admin, Analyst, Viewer roles.
- Collection view/edit permissions.
- Data source none/query_builder/sql permissions.
- Backend-enforced authorization.
- Permission-aware frontend presentation.

### Background operations

- Schema synchronization jobs.
- Column value scanning.
- File import jobs.
- Query caching.
- Scheduled refresh.
- Job progress and error presentation.

### Localization

- Uzbek Latin.
- Russian.
- English.
- Number formatting such as `1 250 000,50`.
- Date formatting: `DD.MM.YYYY`.
- Default timezone: Asia/Tashkent.

### Non-functional requirements

- Desktop-first interface for screens of 1280px and above.
- Tablet dashboard viewing.
- Latest two versions of Chrome, Edge, Firefox, and Safari.
- Virtualized tables.
- Default query result limit: 10,000 rows.
- Configurable maximum: 100,000 rows.
- Default query timeout: 60 seconds.
- Configurable maximum timeout: 300 seconds.
- Cached 10-card dashboard target: under 2 seconds.
- On-premise and offline deployment.
- Target infrastructure: 4 vCPU and 8 GB RAM.
- Target concurrency: 20 simultaneous users.
- Vitest and Playwright testing.

These are product requirements and performance targets, not claims about the current implementation.

### Explicitly outside MVP

- Visual ETL builder.
- AI assistant.
- Real-time streaming.
- Multi-tenant SaaS.
- Mobile application.
- Embedded analytics SDK.
- Public dashboard links.
- Drill-down.
- PDF export.
- SSO/LDAP.
- Row-level security.
- Audit log UI.
- Telegram/email reports.
- Alerts.
- Oracle, ClickHouse, 1C, Google Sheets, and REST API connectors.
- Advanced visualization types.
- Visual query builder joins.
- Calculated fields.
- SQL parameters.

Backend audit logging is required by the specification, but a dedicated audit UI is outside the MVP.

### API contract status

The backend implementation has not yet been analyzed.

Do not claim that any endpoint or feature is implemented merely because it exists in the specification.

The next phase will compare the actual backend source code and OpenAPI contracts against this MVP scope.

Preserve known unresolved specification questions, including:

- Initial setup endpoint.
- Query history endpoint.
- Permission management endpoints.
- Query cancellation lifecycle.
- Query specification schema.
- Visualization configuration schema.

Do not invent answers to these questions.
