Developer Handoff
Layout & Dimensions: Reuses the 232px sidebar and 52px header; list and detail pages use a 1120px–1160px max-width centered container (24px padding) compatible with 1280px+ viewports. Engine picker dialog is 640px max width; connection configuration drawer is 520px wide with sticky footer actions.
Table Columns & Row Actions: 44px comfortable rows (36px header) displaying Source Name, Engine, Host / Database, Connection, Schema Sync, Last Sync (tabular DD.MM.YYYY HH:mm), and Actions menu (Open Details, Test Connection, Sync Schema, Permissions, Edit Settings, Delete Source). Uploaded CSV/Excel files are excluded from this list and handled in File Management.
Engine Selection & Field Differences: Only PostgreSQL 12+, MySQL 8.0+, MariaDB 10.5+, and MSSQL 2016+ are selectable; picking an engine sets the default port (5432, 3306, 1433) and engine-specific option hints (e.g., MSSQL Encrypt / TrustServerCertificate).
Advanced Configuration: Collapsed by default (Query timeout 60s default / 300s max, Max query rows 10,000 default / 100,000 cap, Connection pool size, Connection timeout, Schema allowlist, Engine options). SSH Tunnel is marked as pending backend contract rather than an active form.
Connection Testing & Edit/Delete Lifecycle:
Test Connection runs independently of Save Source, locks inputs while in flight, preserves entered values on any error, and surfaces read-only warnings separately from connectivity errors.
Editing any connection parameter invalidates the prior test; stored passwords are never returned (Configured (hidden) / Saved password configured with optional replacement).
Unsaved edits trigger SYS-09; deleting a source warns that dependent Questions/Dashboards will lose their connection without fabricating dependency counts, and keeps Cancel safely focused.
Synchronization Lifecycle: Follows Queued → Running (indeterminate bar, no fabricated % or ETA, 409 blocks duplicate triggers) → Succeeded / Failed (preserves last valid sync timestamp and exposes Retry Sync). Existing cached schemas remain accessible during sync or failure.
Permissions: Admin manages sources, credentials, sync, permissions entry, and deletion; Analysts only access permitted sources inside Data Explorer / Query Builder / SQL Editor; Viewers have no source management visibility.
Screen Inventory Mapping:
DS-01 (Sources List & Empty/No-Results): @SOURCE-01 — Data Sources List — Populated, @SOURCE-02 — Data Sources — Empty & No Results, @SOURCE-12 — Data Sources — Dark Theme
DS-02 (Engine Picker): @SOURCE-03 — Database Engine Picker
DS-03 (Connection & Advanced Drawer): @SOURCE-04 — Database Connection Form, @SOURCE-05 — Advanced Connection Settings
DS-04 (Source Detail): @SOURCE-08 — Connected Data Source Detail
DS-05 / SYS-09 (Edit & Unsaved Changes): @SOURCE-10 — Edit Connection & Unsaved Changes
DS-06 (Test Lifecycle, Errors & Read-Only Warning): @SOURCE-06 — Connection Test — Testing & Success, @SOURCE-07 — Connection Test — Errors & Read-only Warning
DS-07 (Sync Lifecycle): @SOURCE-09 — Schema Synchronization States
DS-08 (Delete Confirmation & Failure): @SOURCE-11 — Delete Confirmation & Failure
DS-09 (SSH Tunnel Placeholder): @SOURCE-05 — Advanced Connection Settings
Backend-Dependent Assumptions & Gaps:
SSH tunnel fields/driver (DS-09), exact 100,000-row hard cap enforcement, and engine-specific pool/timeout options (B09, B10) require verification against the live backend contract.
Stale metadata threshold and scheduled sync cadence (B11) are not yet confirmed on the backend.
Reusable vs. Feature-Specific Components:
Reusable: Application Shell, Enterprise Table (SYS-12), Filter Bar, Empty/No-Results cards (SYS-02), Skeleton rows (SYS-01), Modal Dialog & Right Drawer (SYS-13), Destructive & Unsaved Confirmations (SYS-08, SYS-09), Inline Alerts (SYS-14).
Feature-Specific: Engine Picker grid, Connection Form & Password-Replacement block, Connection Test result/warning strip, Schema Sync lifecycle card.