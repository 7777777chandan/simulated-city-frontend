# CityPulse — Simple Code Explanation & Interview Prep

## How the Code Works (In Plain English)

1. **`client/src/api/cityApi.js` (Talking to the Server)**
   - Reads `VITE_API_URL` (or falls back to `http://localhost:4000`) and strips any trailing `/`.
   - Uses `AbortController` with a timeout so slow or stuck requests never hang the app forever.
   - Provides four clean functions: `fetchCity`, `fetchHistory`, `fetchEvents`, and `postDistrictAction`.

2. **`client/src/hooks/` (Keeping Data Fresh Without Bugs)**
   - `useCityPolling.js`: Calls `/api/city` every 2 seconds. Instead of `setInterval` (which can pile up overlapping requests if the server is slow), it waits for each request to finish before scheduling the next `setTimeout`. It also waits for **2 consecutive failures** before showing `"Connection lost"` so a single random `500` in chaos mode does not make the banner flicker.
   - `useEventsLog.js`: Fetches `/api/events?since=<lastTimestamp>` so it only downloads new events, reverses them to show newest first, and deduplicates them using a composite key (`id-timestamp-message`) so server restarts (where IDs reset to `1`) never cause duplicate-key crashes.
   - `useCityHistory.js`: Polls `/api/city/history?limit=100` for the trend chart.

3. **`client/src/components/` (What You See on Screen)**
   - `Header.jsx` & `ConnectionBanner.jsx`: Show live sync status and the `"Connection lost"` alert when the server is unreachable.
   - `CitySummary.jsx`: Draws the Happiness Ring and shows the exact happiness formula breakdown (`100 - avg(traffic, pollution) - 10×powerOff - 5×activeEvents`).
   - `CityMap.jsx`: Original isometric SVG night map with animated traffic cars, power-scaled lit windows, pollution haze, dark power-off states, and 1.5s action cues.
   - `DistrictCard.jsx`, `DistrictControls.jsx`, `DistrictDetailModal.jsx`: District cards with color-coded bars, filter/sort controls, and an `Escape`-closable detail modal.
   - `HistoryChart.jsx` & `EventLog.jsx`: Recharts trend chart and newest-first color-coded event feed.

---

## 10 Likely Interview Questions & Answers

1. **Why did you use `setTimeout` after each fetch instead of `setInterval` for 2-second polling?**  
   `setInterval` fires every 2 seconds even if the previous request is still pending, which can cause overlapping requests and out-of-order state updates on slow networks. Scheduling `setTimeout` in `finally` guarantees at most one poll is in flight at a time.

2. **How do you prevent requests from hanging if the backend freezes?**  
   `cityApi.js` wraps every `fetch` in an `AbortController` with a timeout (4.5s for polling, 8s for actions), and cleans up the controller on component unmount.

3. **How does your app handle Chaos Mode (~10% random 500 errors) without flickering the "Connection lost" banner?**  
   `useCityPolling` tracks `consecutiveFailuresRef`. A single failed poll (like a random 500) is ignored while keeping the last known city data on screen. Only after 2 consecutive failures does `isConnectionLost` become `true`.

4. **What happens to the Event Log when the backend server restarts and event IDs start back at `1`?**  
   `useEventsLog` builds a composite deduplication key `${ev.id}-${ev.timestamp}-${ev.message}` instead of relying only on `ev.id`, so React keys never collide and no events are lost or duplicated.

5. **Why is `Plant Trees` disabled when a district's power is off?**  
   Per `server/index.js`, `POST /api/districts/:id/action` with `plant_trees` returns `400 { error: "No power in <District>" }` when `powerOn` is `false`. Disabling the button with an explicit explanation prevents unnecessary failed requests and guides the user.

6. **How do you keep animations smooth during 2-second polling and respect accessibility?**  
   React keys are stable (`district.id`), so components update in place instead of remounting. All animations are wrapped in `<MotionConfig reducedMotion="user">`, `useReducedMotion()` disables continuous SVG/number animations when requested, and CSS includes `@media (prefers-reduced-motion: reduce)`.

7. **How is the City Happiness score calculated?**  
   From `server/index.js`: `clamp(100 - (avgTraffic + avgPollution) / 2 - 10 * powerOffCount - 5 * activeEventsCount, 0, 100)`. We surface this exact breakdown in `CitySummary.jsx`.

8. **How do you ensure there are no duplicate toast alerts for the same active event?**  
   `App.jsx` keeps a `seenEventsRef` `Set` keyed by `${d.id}:${d.activeEvent.id}:${d.activeEvent.startedAt}`. A warning toast only fires the first time an event key appears, and resolved keys are cleaned up when the event clears.

9. **How did you make sure the layout works down to 360px mobile screens?**  
   Responsive Tailwind grid classes (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`), `overflow-x-hidden` on the root container, and stacked icon-above-label action buttons so button text never truncates or overflows.

10. **How does the frontend work both locally and when deployed to Vercel + Render?**  
    `cityApi.js` reads `import.meta.env.VITE_API_URL`, falls back to `http://localhost:4000` for local development, and strips any trailing slash so `${API_BASE_URL}/api/...` always forms a valid URL.
