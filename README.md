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
- **Colour Management, Lighting & Quality:** Explicit `sRGB` colour management with `AgX` tone mapping (chosen over `Neutral` and `ACES` for vibrant roof/water hues), `PCFSoftShadowMap` soft shadows, warm sun + sky hemisphere + cool rim lighting, **High / Medium / Low** quality modes with automatic FPS step-down, and a dev-only FPS & draw-call readout (`?devStats=1`).
- **Seeded Layered Island:** Deterministic fixed-seed (`CITY_ISLAND_SEED = 42071`) domain-warped noise for gentle outer relief, natural riverbanks, harbour cove, grass/moss/soil colour variation, 3-layer geological cutaway edges, and merged rock outcrops while keeping all roads and building plots strictly flat.
- **Detailed Infrastructure:** Suspension bridge with catenary cables, arched road bridge, beam bridge, elevated metro with instanced T-piers, arched station and moving 3-car train, storm drains, power plant with lathed hyperbolic cooling tower, substation with sagging catenary wires, lathed water tower, lathed water treatment plant clarifiers, pipe racks, domed storage tanks, port quay with instanced containers and rotating crane, hospital with helipad, fire station, school, solar roofs, and lathed wind turbines.
- **Custom Water Shader & Boat Physics:** Calm miniature Gerstner waves with matching analytical normals shared between the GLSL shader and floating boats, Schlick Fresnel reflections, turquoise-to-deep-blue depth absorption, animated shallow-riverbed caustics (disabled on Low), shore/pier/weir/wake foam maps, and 48 pooled spray particles at the weir and behind the cruising boat.
- **Instanced Foliage & Atmosphere:** Seeded instanced pine & broadleaf trees, bushes, grass tufts, and wildflowers with gentle wind sway, road/building exclusion, distance/Low-detail culling, pollution-responsive leaf dulling, visible `plant_trees` tree growth, low-resolution raymarched volumetric clouds with faint moving shadows (simple clouds on Low), and cool-blue aerial perspective distinct from local pollution haze.

### Monitoring, Advisor, Replay & Accessibility
- **Non-overlapping 2s Polling & Telemetry:** Tracks `/api/city` response time (`ms`), per-district deltas since last reading, session low/high values, and collected trend sparklines.
- **Level Bars & Pre-Action Explanations:** Every metric bar shows threshold marks at `40` and `70` with `Low` (`0–39`), `Medium` (`40–69`), and `High` (`70–100`) labels. Hovering, focusing, or inspecting an action explains its exact `server/index.js` effect before you click.
- **Advisor, Alerts, Compare & Challenge:** Rule-based Advisor suggestions (manual only), longest-first Active Alerts with jump button, side-by-side District Compare table, and optional 2-minute **Mayor Challenge**.
- **History & Past Replay:** Lazy-loaded Recharts chart with time range (`All`, `Last 60s`, `Last 30s`), series toggles, and a **History replay slider** clearly labelled **Past** with **Back to live** (actions disabled during replay).
- **Event Log & Quick Tools:** Searchable, type/district-filterable log with **CSV export**, **`Ctrl+K` Command Search**, **Notification Drawer**, optional gentle Web Audio sounds (off by default), skippable first-visit guide, and keyboard shortcuts (`1–4`, `B`, `T`, `P`, `R`, `Ctrl+K`, `Esc`).

---

## Screenshots

### Desktop 3D Graphics Overview (`1440×900`)
![CityPulse Graphics Overview](docs/screenshots/atmosphere-clouds-high.png)

### Custom Water Shader & Weir Close-up
![CityPulse Water Shader](docs/screenshots/water-weir-closeup.png)

### Infrastructure Close-up (Power Plant, Substation, Port & Containers)
![CityPulse Industrial Close-up](docs/screenshots/infra-industrial-closeup.png)

### Mobile (`390×844`, City First + Bottom Nav)
![CityPulse Mobile Graphics View](docs/screenshots/graphics-mobile-390.png)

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
