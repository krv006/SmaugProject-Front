Developer Handoff
1. Exact Shell Dimensions
Expanded Sidebar: 232px width, 1px right border, min-h-screen flex column.
Collapsed Sidebar: 56px width, 1px right border, centered icon rail.
Application Header: 52px height, 1px bottom border, 20px (px-5) horizontal padding.
Main Content Area: flex-1 min-w-0 fluid container on #F7F8FA (Light) / #111113 (Dark).
2. Sidebar Section Hierarchy & Item Sizes
Brand Header (52px): Smaug mark + wordmark + collapse toggle (28×28px button).
Primary Nav: Home, Questions, Dashboards — 32px height, 6px radius, 10px horizontal padding, 16px Lucide icons.
Collections Tree: 11px uppercase section header + optional + button (Admin/Analyst); Personal and Shared (28px row height); nested children indented 14px with 1px left guide line.
Data Section (Admin/Analyst only): Data Explorer, Files (32px row height).
Pinned Footer (Admin only): Administration entry (32px height) pinned below the scrollable body.
3. Header Alignment & Spacing
Left: Back-to-parent icon button (28×28px) + Breadcrumb trail (13px, 6px gap, active segment font-semibold).
Right: 240×32px Search trigger (⌘K) + 32px + New primary button (hidden for Viewer) + 32px User avatar pill (10px gap between controls).
4. Expanded / Collapsed Behavior
Toggle button in the 52px sidebar header switches between 232px and 56px.
In 56px mode, each icon carries aria-label and a tooltip on hover/focus; clicking the Collections icon expands the sidebar to 232px so the nested tree can be browsed.
Active destination context always remains visible in the header breadcrumb.
5. Role Visibility Rules
Admin: Sees all nav items (Home, Questions, Dashboards, Collections, Data Explorer, Files, Administration) and all + New options including Connect Database.
Analyst: Sees Home, Questions, Dashboards, Collections, Data Explorer, Files, and + New (excluding Connect Database unless granted). Administration is hidden.
Viewer: Sees Home, Questions, Dashboards, and permitted Collections only. Data, Files, Administration, + New collection, and + New header menu are hidden. Resource-level ACLs are enforced independently on the backend.
6. Scroll & Overflow Behavior
Sidebar header (52px) and Administration footer stay pinned; the middle navigation + Collections tree scrolls independently (overflow-y-auto).
Long Uzbek, Russian, and English collection names use truncate with full-text title tooltips on hover so the 232px rail never expands or wraps awkwardly.
7. Menu & Overlay Placement
Global New Menu (SH-03): 264px popover anchored bottom-right to + New (8px vertical offset, 8px radius, z-30).
User Menu (SH-05 / SH-06): 280px popover anchored bottom-right to the user pill, containing inline Light / Dark / System and O‘zbekcha / Русский / English segmented controls.
Global Search (SH-04): 640px centered modal overlay (96px top offset) with ESC close, ↑↓ keyboard highlight, Enter navigation, 3-row loading skeleton, and empty-state clear action.
8. Responsive Constraints
Built for 1440px desktop with full compatibility down to 1280px (min-w-0 on main workspace and breadcrumb truncation prevent header overflow).
9. Screen Inventory ID Mapping
SH-01 → SHELL-01, SHELL-02, SHELL-08
SH-02 → SHELL-04
SH-03 → SHELL-05
SH-04 → SHELL-07
SH-05 / SH-06 → SHELL-06
SH-07 → SHELL-01 vs SHELL-03
SH-08 (Bootstrap neutral skeleton) → Supported via DS-04 skeleton pattern while /me session resolves.
Ready to proceed to Phase 06.02 (Authentication & Setup) or Home & Getting Started whenever you give the go-ahead.