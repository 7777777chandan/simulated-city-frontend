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
   - `useLocalPrefs.js`: Saves filters, sorting, view mode, day or dusk, detail, and sound preferences in `localStorage`.

3. **`client/src/city/` (The 3D City)**
   - `world.js` and `noise.js`: Where the districts, roads and river are, and the height of the island at any point.
   - `plan.js` and `kit.js`: `plan.js` decides which building goes where. `kit.js` collects every repeated part and draws each kind once with instancing.
   - `uniforms.js`: The link between data and picture. Each reading is a `vec4` with one number per district, and every material looks up its own district. A new reading changes a few numbers and never rebuilds the scene.
   - `sea.js`, `sky.js`, `traffic.js`, `machinery.js`: Water, sky and light, cars and buses, and everything else that moves (metro, turbines, cranes, boats, smoke).
   - `CityCanvas.jsx`: Puts it together, eases readings towards their new values, moves the camera and keeps the name plates from overlapping.

4. **`client/src/components/` (The Interface)**
   - `Stage.jsx` holds the city and its controls. It lazy-loads the 3D code and falls back to `FlatMap.jsx` if WebGL is not available.
   - `DistrictCard`, `Inspector`, `Happiness`, `AlertStack`, `EventLog`, `HistoryChart`, `Compare` and `MayorChallenge` are one section each. `Meter`, `EventTimer` and `ActionButton` are the shared small parts.

---

## 10 Likely Interview Questions & Answers

1. **Why use chained `setTimeout` instead of `setInterval` for 2-second polling?**  
   `setInterval` fires on a fixed clock even if the previous `fetch` is still waiting on a slow network, causing overlapping requests and race conditions. Chaining `setTimeout` in `finally` guarantees at most one poll is active at a time.

2. **How do you handle Chaos Mode (~10% random 500 errors) without flickering the UI?**  
   `useCityPolling` counts consecutive failures (`FAILURES_BEFORE_LOST = 2`). One random `500` leaves last-known data intact without flashing `"Connection lost"`, while 2+ consecutive failures show the banner and pause actions.

3. **How do you keep a Three.js scene fast on phones during 2-second polls?**  
   The 3D code is a separate lazy-loaded chunk. Repeated parts are instanced, the canvas stops when the tab is hidden, and detail steps down on its own if the frame rate drops. Polling only updates shader uniforms, so new data never rebuilds the scene.

4. **Why is `History` replay limited to city averages and happiness?**  
   Because `GET /api/city/history` in `server/index.js` only stores `{ timestamp, avgTraffic, avgPower, avgPollution, happiness }`, not per-district snapshots. Rather than faking district history, our `"Past"` replay explicitly updates the city summary and disables actions while noting that history stores city averages only.

5. **How do you prevent floating 3D district labels from overlapping or clipping on 390px mobile screens?**  
   `LabelProjector` in `CityCanvas.jsx` projects each district's anchor to screen space, clamps it to the part of the stage the panels leave free, and lifts a plate when it would touch another.

6. **How do you ensure WebGL failures never crash the dashboard?**  
   `Stage.jsx` checks for WebGL up front and wraps the canvas in an error boundary. Either way the fallback is `FlatMap.jsx`, a plain grid with the same level colours and click to inspect.

7. **Why use `SectionErrorBoundary` around individual sections like the 3D canvas and chart?**  
   Isolating heavy third-party renderers (`three` and `recharts`) ensures that an unexpected runtime error in one visualization cannot blank out the rest of the control room or action buttons.

8. **How does the `Advisor` decide what action to recommend?**  
   `advisor.js` mirrors `server/index.js` rules directly: `POWER_OUTAGE` / `powerOn: false` -> `Power on` (clears outage & +10/+15 happiness), `TRAFFIC_JAM` -> `Add bus` (clears jam & -20 traffic), high `traffic >= 70` -> `Add bus`, high `pollution >= 70` -> `Plant trees` (only when power is on). It never acts automatically.

9. **How do you make the dashboard accessible to keyboard and screen-reader users alongside a 3D canvas?**  
   All 4 `DistrictCard`s remain standard semantic HTML `<article>`s with visible focus rings, `aria-pressed` states, `aria-label`s, and `Ctrl+K` / `1–4` / `B` / `T` / `P` / `Esc` keyboard shortcuts.

10. **How did you test reliability without modifying `server/`?**  
    We wrote `client/tests/citypulse.test.mjs` using Node's built-in `node:test` runner to import `server/index.js` read-only and verify real action/event behavior alongside level/advisor logic, and checked the layouts in headless Chromium at desktop, tablet and phone widths.
