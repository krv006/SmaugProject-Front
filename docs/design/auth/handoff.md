Developer Handoff
Layout & Dimensions: 1440 × 900 desktop viewport with a 24px outer padding, minimal top utility bar (1392px max width, Smaug mark + wordmark on the left, O‘zbekcha / Русский / English segmented switcher on the right), vertically centered main stage, and subtle footer.
Form Width & Spacing: Login cards are 420px max width (28px padding, 20px section gap, 16px field stack); Setup cards are 460px max width (24px–28px padding, 12px–14px field stack).
Controls & Radii: 36px standard input and primary/secondary button height, 6px control radius, 8px card container radius, 4px base spacing grid, Inter for UI copy and JetBrains Mono with tabular numerals for status codes, timers, and diagnostic details.
Component Variants & States:
Inputs: default, focus ring, aria-invalid error border + ring with inline message, and disabled/in-flight state.
Password field: right-aligned 32 × 32px visibility toggle (Show password / Hide password).
Alerts: Danger (invalid credentials / setup failure), Warning (rate limit countdown / session expired with preserved return path).
Primary submit button: default, hover, focus-visible ring, aria-busy spinner state (prevents duplicate submission), and disabled countdown state.
Light / Dark Mapping: Uses the semantic Canvas, Surface, Elevated, Border, Primary, Primary Subtle, Text Primary/Secondary/Muted, and Danger/Warning/Success roles defined in the approved Design System, with dark primary buttons pairing light indigo fill against dark slate text for AA contrast.
Localization Behavior: Top-right segmented switcher supports O‘zbekcha, Русский, and English on unauthenticated screens with room for longer Uzbek and Russian labels without wrapping.
Inventory Mapping (SCREEN-INVENTORY.md):
AUTH-01 (Initial Administrator Setup): @AUTH — Initial Administrator Setup, @AUTH — Setup Validation & Failure
AUTH-02 (Login): @AUTH — Login — Light, @AUTH — Login — Dark
AUTH-03 / SH-08 (Bootstrap & Backend Unavailable): @AUTH — Application Initialization, @AUTH — Session Expired & Backend Unavailable
AUTH-04 (Login Validation, 401, 429): @AUTH — Login — Validation & Invalid Credentials, @AUTH — Login — Loading & Rate Limit
AUTH-05 / SYS-06 (Session Expired & Return Path): @AUTH — Session Expired & Backend Unavailable
Assumptions Requiring Backend Verification:
Exact setup status and auth endpoint paths, HTTP-only cookie vs. token refresh behavior, and whether 429 responses include a Retry-After header.
Whether concurrent setup attempts return 403 or 409 so the client can re-check setup status and redirect to Login cleanly.
Password complexity rules enforced server-side vs. client-side confirmation matching.