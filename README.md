# CityPulse

A dashboard for watching and running a small simulated city. The city is a live 3D model, and its look comes from the readings: you can see a district in trouble before you read a number.

![The city at dusk](docs/screenshots/city-dusk.jpg)

> **Live Production (`main` branch):** [citypulse-delta-beryl.vercel.app](https://citypulse-delta-beryl.vercel.app)  
> **Backend API (Render):** [citypulse-api-5l8g.onrender.com/api/city](https://citypulse-api-5l8g.onrender.com/api/city)  
> *(Note: The free Render server sleeps when idle, restarts the simulated city on wake-up, and is shared by all visitors.)*

## What the model shows

| Reading | What changes in the city |
|---|---|
| Power | The share of windows that are lit. A district with its power off goes dark, street lamps included. |
| Traffic | How many cars are on that district's roads and how fast they move. A traffic jam slows them to a crawl. |
| Pollution | Smog over the district, heavier chimney smoke, and duller trees. |
| Happiness | The sky. It is clear when the city is happy and grey when it is not. |

Each action answers in the model once the server confirms it: a bus joins the road, new trees grow in, or the lights come back building by building. The district's outline and card flash at the same time.

## Features

- **City view.** Four districts on an island, with a card for each. `/api/city` is polled every 2 seconds without overlapping requests. Click a district in the model, its card or press `1` to `4` to fly to it and open its detail panel.
- **Levels.** 0 to 39 is low (green), 40 to 69 is medium (yellow), 70 to 100 is high (red). Meters are notched at 40 and 70 and always say the level in words. The Traffic, Power and Pollution views colour the whole model by level.
- **Events.** An active event marks the card, the street sign and the ground outline, and raises an alert with a timer counted from `startedAt` and a button that fixes it.
- **Event log.** Newest first, styled by type, with search, filters and CSV export.
- **History.** A line chart of happiness, traffic, power and pollution, with a slider for looking back at past readings.
- **Requests.** Loading state on first load, buttons disabled while an action is in flight, and the server's own success and error messages.
- **Connection lost.** After two failed polls in a row a banner appears, the model loses its colour, the last known data stays up, and polling carries on until the server answers.
- **Also here.** Filter and sort, a compare table with a suggested next step, a two minute mayor challenge, day and dusk, a camera tour, full screen, photo export, a command search (`Ctrl+K`) and optional sounds.
- **Small screens and access.** Tablet and phone layouts, keyboard shortcuts, reduced motion support, and a flat map when WebGL is not available. High, medium and low detail, stepping down on its own if the frame rate drops.

## Screenshots

| Day | A district without power |
|---|---|
| ![Day view](docs/screenshots/city-day.jpg) | ![Power off](docs/screenshots/power-off.jpg) |

| District detail | Connection lost |
|---|---|
| ![District detail](docs/screenshots/district-detail.jpg) | ![Connection lost](docs/screenshots/connection-lost.jpg) |

<img src="docs/screenshots/phone.jpg" alt="Phone layout: the city, and a district's detail sheet" width="520" />

## Built with

React 19, Vite, Three.js (`@react-three/fiber`, `@react-three/drei`), Recharts, Sonner, Lucide icons and the Overpass typeface. Styles are plain CSS in `client/src/index.css`. Every shape in the city is generated in code, with no model or texture files.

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
