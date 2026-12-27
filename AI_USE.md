# AI Use Disclosure

This document is an honest record of how AI tools were used while building **CityPulse**.

## Tools & Models Used
- **Prompt Drafting:** The project requirements and redesign specifications were drafted with **Claude**.
- **Coding, 3D Modelling & Verification Assistant:** **Antigravity** (powered by **Gemini**) was used to:
  - Read and verify `README.md` and `server/index.js` as the API source of truth.
  - Scaffold and later redesign the `client/` React + Vite + Tailwind CSS application into a daylight architect's scale model.
  - Build the procedural low-poly 3D city (`three`, `@react-three/fiber`, `@react-three/drei`) with merged static geometries, instanced vehicles and pedestrians, shared materials, camera fly-to, shading view modes, and WebGL fallback.
  - Implement hover/tap 3D value tooltips, alert/log camera fly-to, `Past` history replay slider, and server-accurate pre-action explanations.
  - Write `README.md`, `AI_USE.md`, and `EXPLAIN.md`.
- **Connectors & Tools Used:**
  - **GitHub plugin (`github`):** Cloned the starter and target repositories, committed, and pushed.
  - **Vercel MCP (`vercel-plugin`):** Linked the GitHub repository to Vercel (`citypulse`), configured `VITE_API_URL`, and deployed production.
  - **Browser Subagent (`browser`) & Headless Chrome:** Tested every button, filter/sort control, 3D camera drag/zoom/fly-to, alert & Event Log focus, `Past` history replay, lost connection & restart recovery, keyboard `Tab`/`Enter`/`Escape`, `prefers-reduced-motion: reduce`, and `390×844` mobile layout, capturing the screenshots in `docs/screenshots/`.

## 3D Assets
- All 3D geometry (terrain, soil edges, river, bridges, buildings, vehicles, trees, wind turbines, cranes, clouds, riverboat) is procedurally generated in code using `three` primitives, extruded bevelled shapes, and `BufferGeometryUtils.mergeGeometries`. No external paid or copyrighted 3D models were used.

## Human Oversight
- Built and reviewed in phases, with `server/` kept completely unmodified.
