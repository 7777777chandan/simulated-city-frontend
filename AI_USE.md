# AI Use Disclosure

This document is an honest record of how AI tools were used while building **CityPulse**.

## Tools & Models Used
- **Prompt Drafting:** The initial project prompts, redesign guidelines, and overnight improvement specifications were drafted with **Claude**.
- **Coding, 3D Modelling & Verification Assistant:** **Antigravity** (powered by **Gemini**) was used to:
  - Read `README.md` and `server/index.js` as the API source of truth (never modifying `server/`).
  - Build and redesign the `client/` React + Vite + Tailwind CSS application as a daylight architect's scale-model control room.
  - Author the procedural low-poly 3D city (`three`, `@react-three/fiber`, `@react-three/drei`) with merged static geometry, instanced vehicles/pedestrians, shared materials, non-overlapping projected labels, camera fly-to, and 2D SVG fallback.
  - Implement telemetry tracking (`useSessionTelemetry`), rule-based Advisor (`advisor.js`), `Ctrl+K` Command Palette, Notification Drawer, `Past` history replay, Mayor Challenge, automated `node --test` suite, and multi-width responsive layouts.
  - Author `README.md`, `AI_USE.md`, `EXPLAIN.md`, `PROGRESS.md`, and `MORNING_REPORT.md`.
- **Connectors & Tools Used:**
  - **GitHub plugin (`github`):** Cloned repositories, created branches (`redesign`, `overnight`), committed, and pushed.
  - **Vercel MCP (`vercel-plugin`):** Linked the repository to Vercel (`citypulse`), configured `VITE_API_URL`, and deployed `main`.
  - **Browser Subagent (`browser`) & Headless Google Chrome:** Tested interactions, keyboard navigation, lost-connection states, `prefers-reduced-motion: reduce`, and captured screenshots at `1440×900`, `768×1024`, and `390×844`.

## 3D & Media Assets
- All 3D geometry is procedurally built in code using `three` primitives, extruded bevelled shapes, and `BufferGeometryUtils.mergeGeometries`.
- Sound cues use the browser's built-in Web Audio API (no external audio files).
- No external paid or copyrighted models, images, or libraries were added.

## Human Oversight
- Early phases were visually reviewed and approved by the user; the `overnight` branch keeps all changes isolated from `main` until human review and merge approval.
