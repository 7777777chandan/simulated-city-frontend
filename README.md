# CityPulse — Living City Dashboard

**CityPulse** is a real-time simulated city monitoring and management dashboard ("a living city at night") built with React, Vite, Tailwind CSS, Motion (`framer-motion`), Recharts, Lucide icons, and Sonner.

> **Live Demo:** [citypulse-delta-beryl.vercel.app](https://citypulse-delta-beryl.vercel.app)  
> **Backend API:** [citypulse-api-5l8g.onrender.com/api/city](https://citypulse-api-5l8g.onrender.com/api/city)  
> *(Note: The free Render server sleeps when idle, restarts the simulated city on wake-up, and is shared by all visitors.)*

---

## Features

### Core Monitoring & Control
- **Non-overlapping 2s Polling:** Polls `/api/city` every 2 seconds with `AbortController` timeouts and zero overlapping requests.
- **City Happiness & Averages:** Animated Happiness Ring (`0–100`), `Avg Traffic`, `Avg Power`, and `Avg Pollution` with color-coded levels (`0–39` green `#34D399`, `40–69` yellow `#FBBF24`, `70–100` red `#F87171`) and tabular numbers.
- **District Management:** Four districts (`Residential`, `Commercial`, `Industrial`, `Green Zone`), each with `Add Bus`, `Plant Trees`, and `Power Off / Restore` actions, loading spinners, exact server toast messages, and a 1.5s highlight glow on success.
- **Power-Off & Active Events:** Districts with `powerOn: false` turn dark/desaturated, show a `Power off` badge, and disable `Plant Trees` with a clear explanation. Active `TRAFFIC_JAM` and `POWER_OUTAGE` events display a live duration timer from `startedAt` and trigger a one-time alert toast.
- **Incremental Event Log:** Polls `/api/events?since=<timestamp>`, displays newest-first entries styled by `ACTION`, `EVENT`, and `RESOLVED`, and deduplicates safely across server restarts.
- **Resilience:** Shows a loading skeleton (and `"Waking up the city, this can take about a minute"` on slow cold starts), tolerates single chaos-mode `500` errors without flickering, and displays a `"Connection lost"` banner while preserving last known data and retrying automatically.

### Interactive Map & Bonus Features
- **Isometric SVG City Map (`Live City Grid`):** Houses, commercial towers, factories, and a park connected by roads with live traffic cars, power-scaled lit windows, pollution haze, jam/outage cues, and 1.5s action animations (respecting `prefers-reduced-motion`).
- **Happiness & Pollution Trend Chart:** Recharts area chart powered by `/api/city/history?limit=100`.
- **Happiness Score Breakdown:** Live math breakdown (`100 - avg(traffic, pollution) - 10×powerOff - 5×activeEvents`).
- **Filter & Sort Controls:** Filter by `All`, `Active Events`, `Power Off`, or `High Stress`; sort by `Default Order`, `Highest Traffic`, `Highest Pollution`, or `Lowest Power`.
- **District Detail Modal:** Click any district on the map or card to inspect full metrics and recent activity (closes with `Escape`).

---

## Screenshots

### Desktop Dashboard
![CityPulse Desktop Dashboard](docs/screenshots/desktop-dashboard.png)

### Connection Lost Banner (Preserved Data & Disabled Actions)
![Connection Lost State](docs/screenshots/connection-lost.png)

### Mobile View (360px, Zero Horizontal Scroll)
![CityPulse Mobile View](docs/screenshots/mobile-view.png)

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
The API runs at `http://localhost:4000`.  
To test random `500` error resilience (chaos mode), run `npm run start:chaos` instead.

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

> **Note:** Render's free tier sleeps when idle, restarts the simulated city on wake-up, and is shared by all visitors.
