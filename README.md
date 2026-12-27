# CityPulse — Living City Control Room

**CityPulse** is a real-time simulated city monitoring and management control room styled as a daylight architect's miniature scale model, built with React, Vite, Tailwind CSS, Three.js (`three`, `@react-three/fiber`, `@react-three/drei`), Recharts, Lucide icons, and Sonner.

> **Live Production (`main` branch):** [citypulse-delta-beryl.vercel.app](https://citypulse-delta-beryl.vercel.app)  
> **Backend API (Render):** [citypulse-api-5l8g.onrender.com/api/city](https://citypulse-api-5l8g.onrender.com/api/city)  
> *(Note: The free Render server sleeps when idle, restarts the simulated city on wake-up, and is shared by all visitors.)*

---

## Features

### Control Room & Responsive Layouts
- **Desktop One-Screen Control Room (`1440×900`):** Top `SummaryStrip` (Happiness ring, averages, district quick selector), center 3D miniature city alongside a collapsible/resizable `SelectedDistrictPanel`, and collapsible `EventLog` below with a **Reset layout** button.
- **Phone Layout (`390×844`):** 3D city shown first, swipeable bottom-sheet district inspector, and a fixed `MobileBottomNav` (`City`, `Alerts`, `History`, `Log`) with `>= 44px` touch targets.
- **Spacing & Views:** Switch between **Comfortable** and **Compact** spacing, **Daylight** and soft **Evening** lighting, **Tour** (presentation orbit mode), **Full screen**, and **Save photo** (PNG screenshot). Preferences persist in `localStorage`.

### 3D Miniature City (`three` + `@react-three/fiber` + `@react-three/drei`)
- **World:** Raised island base with visible soil cutaway edges, carved winding teal river, 3 bridges, main road loop, lane markings, zebra crosswalks, pavements, traffic lights, and street lamps.
- **4 Hand-Crafted Districts:**
  - **Residential:** Varied houses with terracotta/coral/mustard/slate roofs, chimneys, doors, gardens, apartment blocks, school, playground, fences, and parked bikes.
  - **Commercial:** Stepped towers with window grids, rooftop units, shops with awnings/signs, market stalls, cafés with umbrellas, and a clock tower.
  - **Industrial:** Sawtooth factories, striped chimneys with animated smoke, storage tanks, pipes, rotating crane, containers, warehouse, truck, substation, and power lines.
  - **Green Zone:** Mixed pine and broadleaf trees, pond with fountain, paths, benches, flower beds, gazebo, and wind turbines.
- **Live Data & Action Animations:** Instanced cars, taxis, trucks, and pedestrians; riverboat; circling birds; drifting clouds; power-scaled windows & street lamps; pollution smoke, haze, and foliage dullness; desaturated power-off states; brief outage flicker; and server-confirmed animations for `add_bus`, `plant_trees`, and `toggle_power`.
- **Views & Camera:** Hover or tap any 3D district for live values; switch between **Model**, **Traffic**, **Power**, and **Pollution** shading views with a green/amber/red legend; non-overlapping floating labels; 2D corner mini-map; camera fly-to from districts, alerts, or log entries; `Whole city`, `Reset view`, `Detail: High/Low` (with automatic FPS-drop step-down), lazy loading, tab-hidden pause, `prefers-reduced-motion` support, and 2D SVG fallback if WebGL fails.

### Monitoring, Advisor, Replay & Accessibility
- **Non-overlapping 2s Polling & Telemetry:** Tracks `/api/city` response time (`ms`), per-district deltas since last reading, session low/high values, and collected trend sparklines.
- **Level Bars & Pre-Action Explanations:** Every metric bar shows threshold marks at `40` and `70` with `Low` (`0–39`), `Medium` (`40–69`), and `High` (`70–100`) labels. Hovering, focusing, or inspecting an action explains its exact `server/index.js` effect before you click.
- **Advisor, Alerts, Compare & Challenge:** Rule-based Advisor suggestions (manual only), longest-first Active Alerts with jump button, side-by-side District Compare table, and optional 2-minute **Mayor Challenge**.
- **History & Past Replay:** Lazy-loaded Recharts chart with time range (`All`, `Last 60s`, `Last 30s`), series toggles, and a **History replay slider** clearly labelled **Past** with **Back to live** (actions disabled during replay).
- **Event Log & Quick Tools:** Searchable, type/district-filterable log with **CSV export**, **`Ctrl+K` Command Search**, **Notification Drawer**, optional gentle Web Audio sounds (off by default), skippable first-visit guide, and keyboard shortcuts (`1–4`, `B`, `T`, `P`, `R`, `Ctrl+K`, `Esc`).

---

## Screenshots

### Desktop Control Room (`1440×900`)
![CityPulse Desktop Control Room](docs/screenshots/desktop-dashboard.png)

### Tablet (`768×1024`)
![CityPulse Tablet View](docs/screenshots/tablet-view.png)

### Mobile (`390×844`, City First + Bottom Nav)
![CityPulse Mobile View](docs/screenshots/mobile-view.png)

### Connection Lost State
![Connection Lost State](docs/screenshots/connection-lost.png)

---

## Setup From a Fresh Clone

> Requires **Node.js 18+** and **npm**.

### 1. Clone and check out the project
```bash
git clone https://github.com/7777777chandan/simulated-city-frontend.git
cd simulated-city-frontend
```

### 2. Start the simulation server (Terminal 1)
```bash
cd server
npm install
npm start
```
The API runs at `http://localhost:4000`. Run `npm run start:chaos` to test random `500` error resilience.

### 3. Start the frontend client (Terminal 2)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Run Automated Tests, Lint & Build
```bash
cd client
npm test
npm run lint
npm run build
```

### Environment Variable
- `VITE_API_URL` (optional): Backend base URL. Defaults to `http://localhost:4000` if unset. Trailing slashes are handled automatically.
