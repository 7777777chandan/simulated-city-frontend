# CityPulse — Living City Dashboard

**CityPulse** is a real-time simulated city monitoring and management dashboard styled as a daylight architect's miniature scale model, built with React, Vite, Tailwind CSS, Three.js (`three`, `@react-three/fiber`, `@react-three/drei`), Recharts, Lucide icons, and Sonner.

> **Live Demo:** [citypulse-delta-beryl.vercel.app](https://citypulse-delta-beryl.vercel.app)  
> **Backend API:** [citypulse-api-5l8g.onrender.com/api/city](https://citypulse-api-5l8g.onrender.com/api/city)  
> *(Note: The free Render server sleeps when idle, restarts the simulated city on wake-up, and is shared by all visitors.)*

---

## Features

### 3D Miniature City (`three` + `@react-three/fiber` + `@react-three/drei`)
- **Raised Island & World:** Visible layered soil cutaway edges, carved winding teal river, 3 bridges, main road loop, lane markings, zebra crossings, pavements, traffic lights, and street lamps.
- **4 Distinct Hand-Crafted Districts:**
  - **Residential:** Varied houses with terracotta/coral/mustard/slate roofs, chimneys, windows, doors, gardens, apartment blocks, school, playground, fences, and parked bikes.
  - **Commercial:** Stepped towers with window grids, rooftop units, shops with awnings and signs, market stalls, cafés with umbrellas, and a clock tower.
  - **Industrial:** Sawtooth-roof factories, striped chimneys with animated smoke, storage tanks, pipes, rotating crane, containers, warehouse, delivery truck, substation, and power lines.
  - **Green Zone:** Mixed pine and broadleaf trees, pond with animated fountain, paths, benches, flower beds, gazebo, and spinning wind turbines.
- **Live Telemetry & Life:** Instanced cars, taxis, and trucks scale with traffic and queue at jams; lit windows & lamps scale with power (with a visual-only **Evening view** toggle); smoke, haze, and foliage dullness reflect pollution; power-off desaturates the district and stops machines; outages briefly flicker before going dark.
- **Server-Confirmed Action Animations:** `Add bus` sends a blue bus along the loop while cars thin out; `Plant trees` sprouts saplings from the ground; `Toggle power` updates lighting.
- **Interactive Camera & Views:**
  - Hover or tap any 3D district to read its name and three values (`Traffic`, `Power`, `Pollution`).
  - Switch between **Model**, **Traffic**, **Power**, and **Pollution** shading views with a colour legend (`0–39` green, `40–69` amber, `70–100` red).
  - Click any district, active alert, or Event Log entry to fly the camera to that district and open its non-blocking inspector panel (`Whole city`, `Reset view`, and `Escape` return).
  - Lazy-loaded 3D bundle, instanced meshes, shared materials, capped DPR, tab-visibility pause, `High`/`Low` detail toggle (with automatic FPS-drop step-down), `prefers-reduced-motion` support, and automatic 2D SVG fallback if WebGL is unavailable.

### Core Monitoring, Replay & Resilience
- **Non-overlapping 2s Polling:** Polls `/api/city` every 2 seconds with `AbortController` timeouts.
- **City Summary & Breakdown:** Happiness ring (`0–100`), `Avg traffic`, `Avg power`, `Avg pollution`, and exact score breakdown (`100 - avg(traffic, pollution) - 10×powerOff - 5×activeEvents`).
- **Pre-Action Explanations:** Hovering, focusing, or inspecting an action explains its exact effect from `server/index.js` before you click.
- **History Trend & Past Replay:** Recharts line chart powered by `/api/city/history?limit=100`, with a **History replay slider** clearly labelled **Past**, a **Back to live** button, and disabled actions during replay.
- **Incremental Event Log:** Polls `/api/events?since=<timestamp>`, displays newest-first entries styled by `Action`, `Event`, and `Resolved`, deduplicates safely across server restarts, and lets you click entries to focus the 3D camera.
- **Resilience:** Loading skeleton (and `"Waking up the city, this can take about a minute"` on cold starts), chaos-mode tolerance, and a `"Connection lost"` banner preserving last known data while retrying automatically.

---

## Screenshots

### Desktop 3D Scale Model (`1440×900`)
![CityPulse Desktop Dashboard](docs/screenshots/desktop-dashboard.png)

### Mobile View (`390×844`)
![CityPulse Mobile View](docs/screenshots/mobile-view.png)

### Connection Lost State
![Connection Lost State](docs/screenshots/connection-lost.png)

---

## Setup From a Fresh Clone

> Requires **Node.js 18+** and **npm**.

### 1. Clone the repository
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
The API runs at `http://localhost:4000`. To test random `500` error resilience (chaos mode), run `npm run start:chaos`.

### 3. Start the frontend client (Terminal 2)
```bash
cd client
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

### Environment Variable
- `VITE_API_URL` (optional): Backend base URL. Defaults to `http://localhost:4000` if unset. Trailing slashes are handled automatically.

---

## Deployment

### A. Backend on Render
1. Go to **Render** -> **New** -> **Web Service** and connect this repository.
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Choose the **Free** instance and deploy. Verify `<render-url>/api/city` returns JSON.

### B. Frontend on Vercel
1. Go to **Vercel** -> **Add New** -> **Project** and import this repository.
2. Set **Root Directory** to `client` and **Framework Preset** to `Vite`.
3. Add environment variable `VITE_API_URL` = your Render URL **without** a trailing slash.
4. Click **Deploy**.
