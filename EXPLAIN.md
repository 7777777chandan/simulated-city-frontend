# CityPulse — Simple Code Explanation & Interview Prep

## How the Code Works (In Plain English)

1. **`client/src/api/cityApi.js` (Talking to the Server)**
   - Reads `VITE_API_URL` (or falls back to `http://localhost:4000`) and removes any trailing `/`.
   - Wraps every `fetch` in an `AbortController` timeout so a hung server never freezes the UI.

2. **`client/src/hooks/` (Live Data & Session Tracking)**
   - `useCityPolling.js`: Polls `/api/city` every 2 seconds using chained `setTimeout` calls so requests never overlap. Measures response time in `ms`, keeps last-known data if the server drops, and waits for **2 consecutive failures** before showing `"Connection lost"` so single chaos-mode `500`s don't flicker the banner.
   - `useEventsLog.js`: Fetches `/api/events?since=<timestamp>` so it only downloads new entries, reverses them to newest-first, and deduplicates with `id-timestamp-message` so server restarts (where IDs reset to `1`) never cause duplicate-key bugs.
   - `useCityHistory.js`: Polls `/api/city/history?limit=100` for the trend chart and `Past` replay slider.
   - `useSessionTelemetry.js`: Records real per-district changes (`delta`), session `min`/`max`, and up to 30 collected samples for each district's mini sparkline.
   - `useLocalPrefs.js`: Saves filters, view mode, spacing, lighting, and sound preferences in `localStorage`.

3. **`client/src/components/city3d/` & `City3DWrapper.jsx` (The 3D Miniature City)**
   - `WorldTerrain.jsx`: Builds a raised island with two-tone soil edges, a carved winding teal river, 3 bridges, road loop, lane markings, crosswalks, traffic lights, and street lamps using merged static geometry (`mergeStaticGeometries`).
   - `ResidentialDistrict.jsx`, `CommercialDistrict.jsx`, `IndustrialDistrict.jsx`, `GreenDistrict.jsx`: Procedural low-poly architectural blocks with bevelled edges, shared `MeshStandardMaterial` instances (`palette.js`), lit windows, rotating crane, smoke, wind turbines, and fountain.
   - `CityLife.jsx`: Instanced cars, taxis, trucks, and pedestrians plus riverboat, circling birds, drifting clouds, and server-confirmed action animations (`add_bus`, `plant_trees`, `toggle_power`).
   - `City3DCanvas.jsx` & `City3DWrapper.jsx`: Lazy-loaded via `React.lazy`, pauses when the browser tab is hidden (`frameloop="never"`), steps down to Low detail if FPS drops, clamps & separates floating 3D labels so they never overlap, and falls back to the 2D SVG `CityMap` if WebGL is unavailable.

4. **`client/src/components/` (Control Room UI)**
   - `Header.jsx` & `SummaryStrip.jsx`: Plain-English city status line, Happiness ring + score math breakdown, averages with `40`/`70` threshold marks, and district quick-selector buttons.
   - `SelectedDistrictPanel.jsx`: Resizable/collapsible right inspector on desktop; swipeable bottom sheet on phones.
   - `AlertsAndAdvisorPanel.jsx`, `CompareDistricts.jsx`, `EventLog.jsx`, `HistoryChart.jsx`, `CommandPalette.jsx`, `NotificationDrawer.jsx`, `HelpGuideModal.jsx`, `MobileBottomNav.jsx`: Supporting tools built strictly on real server rules (`advisor.js`) and real API data.

---

## 10 Likely Interview Questions & Answers

1. **Why use chained `setTimeout` instead of `setInterval` for 2-second polling?**  
   `setInterval` fires on a fixed clock even if the previous `fetch` is still waiting on a slow network, causing overlapping requests and race conditions. Chaining `setTimeout` in `finally` guarantees at most one poll is active at a time.

2. **How do you handle Chaos Mode (~10% random 500 errors) without flickering the UI?**  
   `useCityPolling` counts consecutive failures (`FAILURES_BEFORE_LOST = 2`). One random `500` leaves last-known data intact without flashing `"Connection lost"`, while 2+ consecutive failures show the banner and pause actions.

3. **How do you keep a Three.js scene fast on phones during 2-second polls?**  
   We use `React.lazy` code splitting, shared materials (`palette.js`), `mergeStaticGeometries` for roads/markings/fences, `<instancedMesh>` for cars and pedestrians, `dpr={[1, 2]}` capping, `frameloop="never"` when `document.hidden` is true, and an automatic `PerformanceMonitor` that steps down to Low detail if FPS drops. Plus we pass telemetry refs into `useFrame` so polling updates never rebuild the 3D scene.

4. **Why is `History` replay limited to city averages and happiness?**  
   Because `GET /api/city/history` in `server/index.js` only stores `{ timestamp, avgTraffic, avgPower, avgPollution, happiness }`, not per-district snapshots. Rather than faking district history, our `"Past"` replay explicitly updates the city summary and disables actions while noting that history stores city averages only.

5. **How do you prevent floating 3D district labels from overlapping or clipping on 390px mobile screens?**  
   `LabelProjector` projects each district's 3D anchor via `vector.project(camera)`, clamps `x`/`y` against the overlay container's `clientWidth`/`clientHeight` and the label's `offsetWidth`/`offsetHeight`, and runs a quick repulsion pass to separate colliding boxes.

6. **How do you ensure WebGL failures never crash the dashboard?**  
   `City3DWrapper` checks WebGL context creation up front and wraps `LazyCity3DCanvas` in a `WebGLErrorBoundary` that falls back cleanly to the 2D SVG `CityMap` (which shares the same shading view modes and click-to-inspect behavior).

7. **Why use `SectionErrorBoundary` around individual sections like the 3D canvas and chart?**  
   Isolating heavy third-party renderers (`three` and `recharts`) ensures that an unexpected runtime error in one visualization cannot blank out the rest of the control room or action buttons.

8. **How does the `Advisor` decide what action to recommend?**  
   `advisor.js` mirrors `server/index.js` rules directly: `POWER_OUTAGE` / `powerOn: false` -> `Power on` (clears outage & +10/+15 happiness), `TRAFFIC_JAM` -> `Add bus` (clears jam & -20 traffic), high `traffic >= 70` -> `Add bus`, high `pollution >= 70` -> `Plant trees` (only when power is on). It never acts automatically.

9. **How do you make the dashboard accessible to keyboard and screen-reader users alongside a 3D canvas?**  
   All 4 `DistrictCard`s remain standard semantic HTML `<article>`s with visible focus rings, `aria-pressed` states, `aria-label`s, and `Ctrl+K` / `1–4` / `B` / `T` / `P` / `Esc` keyboard shortcuts.

10. **How did you test reliability without modifying `server/`?**  
    We wrote `client/tests/citypulse.test.mjs` using Node's built-in `node:test` runner to import `server/index.js` read-only and verify real action/event behavior alongside level/advisor logic, plus end-to-end browser tests at `1440`, `768`, and `390` widths.
