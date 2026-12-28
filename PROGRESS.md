# Overnight Progress Log (`overnight` branch)

## Done
- Created `overnight` branch from `redesign` (`8228307`), keeping `server/` untouched.
- **Priority 1 (Reliability):** Measured `responseTimeMs`, added `AbortController` cleanup across all polling hooks (`useCityPolling`, `useEventsLog`, `useCityHistory`), added `SectionErrorBoundary`, and expanded automated unit & API tests (`client/tests/citypulse.test.mjs`, **8/8 passing** including polling, actions, incremental events, and connection recovery). Verified chaos mode (`npm run start:chaos`) live in Playwright across 8 poll cycles (observed random 500 with 0 page errors and 0 banner flickers).
- **Zero-Warning Code Quality:** Fixed all `set-state-in-effect` lint warnings (`CommandPalette.jsx`, `useSessionTelemetry.js`, `useCityPolling.js`, `useEventsLog.js`, `useCityHistory.js`) so `npm run lint` passes with **0 errors and 0 warnings**.
- **Priority 2 & UI Upgrades (Control Room & 3D):**
  - One-screen control room on desktop (`SummaryStrip` + 3D `City3DWrapper` + collapsible/resizable `SelectedDistrictPanel` + collapsible `EventLog`), plus SummaryStrip truncation fix at `1280px`.
  - Mobile-first ordering (`City` first on phones), swipeable District Bottom Sheet, and `MobileBottomNav` (`City`, `Alerts`, `History`, `Log`).
  - Non-overlapping 3D floating labels with `LabelProjector` repulsion & parent-bounds clamping, 3D Mini-map, `Ctrl+K` Command Search, Notification Drawer, Presentation Tour mode, Comfortable/Compact spacing, Daylight/Evening view (`docs/screenshots/evening-view.png` verified), and `Reset layout`.
- **Priority 3 (Useful Features):**
  - Rule-based `Advisor` (derived strictly from `server/index.js`), longest-first Active Alerts with jump button, per-district delta/session min-max/`DistrictSparkline`, History range & series toggles + `Past` replay slider, side-by-side `CompareDistricts`, and `EventLog` search/type/district filters + CSV export.
- **Priority 4 & 5 (Delight & Quality):**
  - First-visit skippable guide & Help shortcuts modal (`1–4`, `B`, `T`, `P`, `Ctrl+K`, `R`, `Esc`), optional gentle Web Audio chime (off by default), 3D photo capture & fullscreen, Mayor Challenge, `localStorage` preference persistence, code-split `City3DCanvas` and `HistoryChart`, SEO/Open Graph meta + `preview.png`.
- **Multi-width Verification & Visual Critique:** Verified at `1440×900`, `1280×712`, `768×1024`, and `390×844`; fixed mobile label right-edge clamping, moved mini-map to bottom-left away from toasts, elevated `mobileOffset` above `MobileBottomNav`, and fixed `SummaryStrip` label truncation at `1280px`.
- Updated `README.md`, `AI_USE.md`, `EXPLAIN.md`, and `MORNING_REPORT.md`.

## Next
- User reviews `overnight` branch (`git diff main..overnight`) and decides whether to merge into `main` or discard.

## Problems
- Inside the browser subagent sandbox, tabs kept open longer than ~30s hit a guest proxy `403` on `/api/*` until reloaded; direct `curl` and Playwright/headless Chrome against `localhost:5173`/`4000` work with 0 errors.

