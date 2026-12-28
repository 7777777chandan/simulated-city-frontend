# AI Use Disclosure

This document is an honest record of how AI tools were used while building **CityPulse**.

## Tools & Models Used
- **Prompt Drafting:** The initial project prompts, redesign guidelines, and overnight improvement specifications were drafted with **Claude**.
  - **Coding, 3D Modelling & Verification Assistant:** **Antigravity** (powered by **Gemini**) was used to:
    - Read `README.md` and `server/index.js` as the API source of truth (never modifying `server/`).
    - Build and redesign the `client/` React + Vite + Tailwind CSS application as a daylight architect's scale-model control room.
    - Author the procedural 3D city (`three`, `@react-three/fiber`, `@react-three/drei`) with `AgX` tone mapping, `PCFSoftShadowMap`, 3-tier quality modes (`High`/`Medium`/`Low`), fixed-seed domain-warped layered island (`noise.js`), bevel/extrude/lathe/tube infrastructure (`ElevatedMetro`, bridges, power plant, hospital, fire station, water tower, treatment plant, port), custom Gerstner water shader (`waterSystem.js`), instanced foliage (`FoliageSystem.jsx`), and raymarched volumetric clouds (`AtmosphereSystem.jsx`).
    - Implement telemetry tracking (`useSessionTelemetry`), rule-based Advisor (`advisor.js`), `Ctrl+K` Command Palette, Notification Drawer, `Past` history replay, Mayor Challenge, automated `node --test` suite (`11/11`), and multi-width responsive layouts.
    - Author `README.md`, `AI_USE.md`, `EXPLAIN.md`, `PROGRESS.md`, and `MORNING_REPORT.md`.
- **Visual rebuild:** **Claude Code** later rewrote the interface and the 3D city (`client/src/city`, `client/src/components`, `client/src/index.css`) and updated the tests, README and EXPLAIN to match. The Tailwind styles, Gerstner water shader, raymarched clouds and `components/city3d` files described above were replaced in that pass.
- **Connectors & Tools Used:**
  - **GitHub plugin (`github`):** Cloned repositories, created branches (`redesign`, `overnight`, `graphics`), committed, and pushed.
  - **Vercel MCP (`vercel-plugin`):** Linked the repository to Vercel (`citypulse`), configured `VITE_API_URL`, and deployed `main`.
  - **Browser Subagent (`browser`) & Playwright / Headless Chromium:** Tested interactions, keyboard navigation, lost-connection states, `prefers-reduced-motion: reduce`, WebGL fallback, quality modes, server actions, and captured screenshots at `1440×900`, `768×1024`, and `390×844`.

## 3D & Media Assets
- All 3D geometry and shaders are procedurally built in code using `three` (`ExtrudeGeometry`, `LatheGeometry`, `TubeGeometry`, `InstancedMesh`, `ShaderMaterial`, and `BufferGeometryUtils.mergeGeometries`).
- Sound cues use the browser's built-in Web Audio API (no external audio files).
- No external paid or copyrighted models, images, or libraries were added.

## Human Oversight
- Early phases were visually reviewed and approved by the user; the `overnight` and `graphics` branches keep all changes isolated from `main` until human review and merge approval.
