Developer Handoff
1. Semantic Token Values & Light/Dark Mapping
Role	Light	Dark	Notes
bg-canvas	#F7F8FA	#111113	App background
bg-surface	#FFFFFF	#18181B	Cards, panels, tables, header
bg-elevated	#F4F4F5	#202024	Table headers, toolbars, popovers
border	#E4E4E7	#2C2C30	Default 1px panel/control border
border-strong	#D4D4D8	#3F3F46	Hover/active input borders
primary	#4F46E5	#818CF8	Primary actions, active nav, focus
primary-hover	#4338CA	#A5B4FC	Hover state
primary-subtle	#EEF2FF	#1E1B4B	Active nav/filter chip fill
primary-foreground	#FFFFFF	#0F172A	Text on primary button
text-primary	#18181B	#F4F4F5	Headings, primary data
text-secondary	#52525B	#A1A1AA	Labels, secondary copy
text-muted	#63636E	#8E8E98	Metadata, captions, NULL
text-disabled	#A1A1AA	#52525B	Disabled controls only
success / bg	#15803D / #DCFCE7	#4ADE80 / #052E16	Synced, ready, positive rules
warning / bg	#B45309 / #FEF3C7	#FBBF24 / #451A03	Read-only warning, stale, delayed
danger / bg	#B91C1C / #FEE2E2	#F87171 / #450A0A	Errors, 422/500, destructive actions
info / bg	#1D4ED8 / #DBEAFE	#60A5FA / #172554	Running, syncing, read-only badge
2. Typography Scale (Inter + JetBrains Mono)
page-title: 20px / 28px, weight 600, tracking -0.015em
section-title: 15px / 22px, weight 600, tracking -0.01em
component-title: 14px / 20px, weight 600
body: 14px / 20px, weight 400
form-label: 13px / 18px, weight 500
table-text: 13px / 18px, weight 400, tabular-nums
metadata / caption: 12px / 16px, weight 500, tabular-nums
code / sql: 12.5px / 18px, JetBrains Mono, weight 400
3. Spacing, Sizing & Density Rules
Base grid: 4px (4, 8, 12, 16, 20, 24, 32px).
Shell: Sidebar 232px (collapsed 56px), Header 52px, Desktop target 1440px (compatible down to 1280px).
Radii: 4px (badges/chips), 6px (buttons/inputs/controls), 8px (cards/dialogs/drawers).
Elevation: Flat 1px borders on panels and tables; subtle shadow (0 4px 12px rgba(0,0,0,0.08)) reserved for floating overlays (popovers, dropdowns, dialogs).
Standard Density (Forms, Settings, Collection Lists, Admin): 36px control height, 40px table row height.
Compact Density (SQL Workspace, Data Explorer, Query Builder, Analytical Tables): 32px control height, 32px table row height.
4. Component Variants & Chart Palettes
Buttons: primary, secondary (1px border), ghost, destructive, danger-subtle, plus 36px / 32px icon buttons; all support default, hover, focus-visible, active, disabled, and loading.
Charts (ECharts):
Categorical (8-color): #4F46E5, #0284C7, #0D9488, #D97706, #E11D48, #7C3AED, #16A34A, #64748B.
Sequential (6-step Indigo): #EEF2FF → #C7D2FE → #A5B4FC → #818CF8 → #4F46E5 → #3730A3.
Supported types only: Table, KPI, Vertical Bar, Horizontal Bar, Stacked Bar, Line (with null gaps), Area, Pie, Donut, Pivot Table.
5. Accessibility & Localization Requirements
WCAG 2.1 AA: Minimum 4.5:1 contrast for all active text and 3:1 for UI borders/icons; visible 2px focus ring (#4F46E5 light / #818CF8 dark) with 2px offset.
Status & Color: Always pair semantic colors with text labels or Lucide icons; conditional formatting cells must keep numeric text legible.
Multilingual & Formatting: Support Uzbek Latin, Russian, and English without clipping (min-h-* over fixed heights); format numbers as 1 250 000,50, dates as DD.MM.YYYY, timezone Asia/Tashkent; render NULL distinctly from 0 and empty strings.
6. Decisions Differing from Proposed Foundation
Dark primary-foreground set to #0F172A (instead of #FFFFFF): White text on #818CF8 yields only 3.04:1 contrast; #0F172A achieves 6.08:1 AA compliance.
text-muted adjusted to #63636E (Light) and #8E8E98 (Dark): Standard #71717A falls slightly below 4.5:1 on #F7F8FA / #F4F4F5 surfaces; #63636E guarantees ≥ 5.3:1 across all light surfaces.
Let me know when you're ready to begin designing the application screens (starting with Shell, Authentication, or Home) using this approved Design System.