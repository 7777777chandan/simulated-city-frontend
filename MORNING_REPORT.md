# Morning Report (`overnight` branch)

All overnight upgrades were built and verified on the **`overnight`** branch (branched from `redesign`, with **`server/` completely untouched** and **`main` untouched**).

---

## What Was Added
1. **Priority 1 — Reliability & Tests:**
   - Response-time measurement (`ms`) and timeout-safe non-overlapping 2s polling in `useCityPolling.js`; `AbortController` cleanup in `useEventsLog.js` and `useCityHistory.js`.
   - `SectionErrorBoundary.jsx` isolating the 3D scene, summary, and history chart.
   - Automated unit & server-integration tests (`client/tests/citypulse.test.mjs` via `npm test`).
2. **Priority 2 & Priority UI Upgrades — Control Room & 3D City:**
   - **Desktop one-screen control room (`1440×900`):** Top `SummaryStrip` (Happiness ring, averages with `40`/`70` marks, District Selector strip), large center 3D city (`City3DWrapper` + `City3DCanvas` with 4 hand-crafted districts, river, 3 bridges, soil edges, vehicles, pedestrians, boat, birds, clouds, turbines, and server-confirmed action animations), collapsible/resizable `SelectedDistrictPanel` on the right, and collapsible `EventLog` below, with **Reset layout**.
   - **Mobile control room (`390×844`):** 3D city first under the header, swipeable District Bottom Sheet, and fixed `MobileBottomNav` (`City`, `Alerts`, `History`, `Log`) with `>= 44px` touch targets.
   - **Interaction & Views:** Non-overlapping clamped 3D labels, 2D corner mini-map, `Ctrl+K` Command Search, Notification Drawer, Presentation Tour mode, Comfortable/Compact spacing, Daylight/Evening lighting, and `localStorage` persistence (`useLocalPrefs.js`).
   - **Real Data Display:** Plain-word city status line (`getCityStatusLine`), metric deltas since previous reading, session low/high tracking (`useSessionTelemetry.js`), consistent icons, tooltips, and helpful empty states.
3. **Priority 3, 4 & 5 — Tools, Delight & Quality:**
   - Rule-based **Advisor** (`advisor.js`), longest-first **Active Alerts**, per-district collected sparklines (`DistrictSparkline.jsx`), **History** time-range & series toggles + `Past` replay slider, side-by-side **Compare districts**, **Event Log** search/type/district filters + **CSV export**, first-visit guide & Help shortcuts modal (`1–4`, `B`, `T`, `P`, `R`, `Ctrl+K`, `Esc`), optional gentle Web Audio chimes (off by default), 3D photo download & fullscreen, **Mayor Challenge**, lazy code splitting (`City3DCanvas` + `HistoryChart`), and SEO/Open Graph meta tags + `preview.png`.

---

## Pass / Fail / Not Tested Table
| Check | Result | Notes |
|---|---|---|
| `npm test` (`node --test tests/*.test.mjs`) | **PASS** | 8/8 automated tests passed (level/happiness bounds, advisor/status line, server actions, `plant_trees` 400 guard, `cityApi` requests & errors, chaos tolerance & connection recovery, incremental event dedup) |
| `npm run lint` (`oxlint`) | **PASS** | `0` errors and `0` warnings across 42 files |
| `npm run build` (`vite build`) | **PASS** | Entry bundle `359 kB` (`105 kB` gzip); `City3DCanvas` (`986 kB`) and `HistoryChart` (`414 kB`) code-split lazily |
| `server/` untouched (`git diff --stat server/`) | **PASS** | Zero modifications in `server/` |
| Desktop `1440×900` & `1280×712` layouts | **PASS** | Verified in browser & Playwright (`docs/screenshots/desktop-dashboard.png`, `docs/screenshots/evening-view.png`); fixed `SummaryStrip` label truncation at `1280px` |
| Tablet `768×1024` layout, zero horizontal overflow | **PASS** | Verified (`body` width `753px`, `maxRight: 733px`, `docs/screenshots/tablet-view.png`) |
| Mobile `390×844` city-first, swipeable bottom sheet, bottom nav, clamped labels | **PASS** | Verified (`docs/screenshots/mobile-view.png`); all 4 labels inside canvas, zero horizontal overflow |
| Evening theme & lit building windows/street lamps | **PASS** | Verified in browser & Playwright (`docs/screenshots/evening-view.png`, `0` console errors); powered districts light up while outage districts stay dark |
| All 3 actions on all 4 districts + pre-action explanations | **PASS** | Verified `Add bus`, `Plant trees`, `Power off`/`Power on` toasts, disabled states, and Event Log entries |
| `Ctrl+K` Search, Notification Drawer, Help (`?`), Tour mode, Mayor Challenge | **PASS** | All verified interactively in browser |
| History range/toggles, `Past` replay slider, `Back to live`, Log filters & CSV | **PASS** | Verified in browser (CSV download click triggers blob download) |
| Lost connection (`Connection lost` banner, disabled actions) | **PASS** | Verified with port `4000` stopped (`docs/screenshots/connection-lost.png`) |
| Chaos mode (`npm run start:chaos`) | **PASS** | Verified live in Playwright across 8 poll cycles (captured HTTP 500 chaos fault with `0` page errors and `0` connection-lost banner flickers) |
| `prefers-reduced-motion: reduce` | **PASS** | Verified in headless Chrome with `--force-prefers-reduced-motion` |
| WebGL-disabled 2D SVG fallback (`--disable-gpu`) | **PASS (DOM verified)** | Verified `City scale model` rendered cleanly without WebGL |
| Vercel branch preview URL | **Built (`READY`, SSO-protected)** | `https://citypulse-git-overnight-abc-s.vercel.app` redirects unauthenticated visitors to Vercel SSO login (Vercel Deployment Protection); production `main` stays untouched at `https://citypulse-delta-beryl.vercel.app` |

---

## Screenshots Included
- `docs/screenshots/desktop-dashboard.png` (`1440×900` desktop control room)
- `docs/screenshots/evening-view.png` (`1440×900` evening view with lit windows/lamps)
- `docs/screenshots/tablet-view.png` (`768×1024` tablet layout)
- `docs/screenshots/mobile-view.png` (`390×844` phone city-first + bottom nav)
- `docs/screenshots/connection-lost.png` (`Connection lost` degraded state)

---

## Known Problems / Notes
- Inside the browser subagent sandbox, tabs left open longer than ~30s hit a guest proxy `HTTP 403` on `/api/*` until reloaded (environment proxy behaviour; direct `localhost` Chrome & `curl` have 0 errors).
- Headless SwiftShader WebGL triggers `Detail: Low` automatically on slower software-rendered sessions (by design, protecting frame rates on low-end hardware).

---

## How to Review, Merge, or Discard `overnight`

1. **Test locally first:**
   ```bash
   git fetch origin
   git checkout overnight
   cd server && npm start
   # in a second terminal:
   cd client && npm install && npm run dev
   ```
2. **If you like it and want to merge into `main` (and deploy to Vercel production):**
   ```bash
   git checkout main
   git merge overnight
   git push origin main
   ```
3. **If you want to discard `overnight` completely:**
   ```bash
   git checkout main
   git branch -D overnight
   git push origin --delete overnight
   ```
