# CityPulse

A dashboard for watching and running a small simulated city. The city is a live 3D model, and its look comes from the readings: you can see a district in trouble before you read a number.

![The city at dusk](docs/screenshots/city-dusk.jpg)

**Live site:** [citypulse-live.vercel.app](https://citypulse-live.vercel.app)

The live site uses a [free API server](https://citypulse-api-5l8g.onrender.com/api/city) that sleeps when nobody is using it. The first load can take up to a minute, the city starts over each time the server wakes, and everyone who visits shares the same city.

## What the model shows

| Reading | What changes in the city |
|---|---|
| Power | The share of windows that are lit. A district with its power off goes dark, street lamps included. |
| Traffic | How many cars are on that district's roads and how fast they move. A traffic jam slows them to a crawl. |
| Pollution | Smog over the district, heavier chimney smoke, and duller trees. |
| Happiness | The sky. It is clear when the city is happy and grey when it is not. |

Each action answers in the model once the server confirms it: a bus joins the road, new trees grow in, or the lights come back building by building. The district's outline and card flash at the same time.

## Running the city

| Action | Effect | Clears |
|---|---|---|
| Add bus | Traffic drops by 20 | A traffic jam |
| Plant trees | Pollution drops by 15. Needs power. | |
| Power off or on | Off cuts power to 0 and costs 10 happiness, while pollution slowly falls. On lets it climb back. | A power outage, when turned on |

Levels drift back towards normal for each district, so no fix is permanent. A new traffic jam or power outage starts every 30 to 60 seconds.

Happiness starts at 100, then loses the average of traffic and pollution, 10 for each district without power and 5 for each active event.

### Keyboard shortcuts

| Key | What it does |
|---|---|
| `1` to `4` | Go to a district |
| `B`, `T`, `P` | Add a bus, plant trees or switch power in the selected district |
| `R` | Reset the camera |
| `Ctrl+K` | Search commands |
| `Esc` | Back to the whole city |

## Features

- **City view.** Four districts on an island, with a card for each. `/api/city` is polled every 2 seconds without overlapping requests. Click a district in the model, its card or press `1` to `4` to fly to it and open its detail panel.
- **Levels.** 0 to 39 is low (green), 40 to 69 is medium (yellow), 70 to 100 is high (red). Meters are notched at 40 and 70, and say the level in words where there is room. The Traffic, Power and Pollution views colour the whole model by level.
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

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer in the 20 series, or 22.12 or newer.

Get the code:

```bash
git clone https://github.com/7777777chandan/simulated-city-frontend.git
cd simulated-city-frontend
```

Start the simulation server. It has nothing to install and runs at `http://localhost:4000`.

```bash
cd server
npm start
```

In a second terminal, start the dashboard, then open `http://localhost:5173`.

```bash
cd client
npm install
npm run dev
```

To see how the dashboard copes with a server that fails at random, start the server with `npm run start:chaos` instead.

### Checks

Run these in `client`:

```bash
npm test
npm run lint
npm run build
```

### Using another server

Set `VITE_API_URL` to the server's address before you start or build the client. Without it, the client uses `http://localhost:4000`.

## API

| Request | What it returns or does |
|---|---|
| `GET /api/city` | The four districts and the city summary |
| `GET /api/city/history?limit=20` | City averages and happiness, one reading a second, up to 100 |
| `GET /api/events?since=<timestamp>` | Log entries after a time in milliseconds |
| `POST /api/districts/:id/action` | Runs an action. Body: `{ "action": "add_bus" }`, `"plant_trees"` or `"toggle_power"` |
| `POST /api/reset` | Starts the city over |

## Where things are

| Path | What is in it |
|---|---|
| `client/src/city` | The 3D city: layout, materials, sea, sky, traffic, moving parts |
| `client/src/components` | The interface around the city |
| `client/src/hooks` | Polling, event log, history, saved preferences |
| `client/src/utils` | Levels, event names and the advice rules |
| `client/tests` | Tests |
| `server` | The simulation. It comes from the original starter. |

[EXPLAIN.md](EXPLAIN.md) goes through how the code works, and [AI_USE.md](AI_USE.md) records how AI tools were used.
