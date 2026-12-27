# AI Use Disclosure

This document is an honest record of how AI tools were used while building **CityPulse**.

## Tools & Models Used
- **Prompt Drafting:** The project prompt and requirements checklist were drafted with **Claude**.
- **Coding, Testing & Verification Assistant:** **Antigravity** (powered by **Gemini**) was used to:
  - Read and verify `README.md` and `server/index.js` as the API source of truth.
  - Scaffold the `client/` React + Vite + Tailwind CSS application.
  - Write the API client (`client/src/api/cityApi.js`), custom polling/events/history hooks, isometric SVG map, Motion animations, Recharts history chart, and UI components.
  - Write `README.md`, `AI_USE.md`, and `EXPLAIN.md`.
- **Connectors & Tools Used:**
  - **GitHub plugin (`github`):** Cloned the starter and target repositories, committed, and pushed to `main`.
  - **Vercel MCP (`vercel-plugin`):** Linked the GitHub repository to Vercel (`citypulse`), configured `VITE_API_URL`, and triggered the production deployment.
  - **Image Generation (`generate_image`):** Created the Phase 1 visual design preview before coding.
  - **Browser Subagent (`browser`):** Ran live end-to-end tests against both the local dev environment and the live Vercel + Render deployment, including chaos mode, server stop/restart, keyboard navigation, and screenshot capture.

## Human Oversight
- The project was built in phases (Plan -> Core -> Map & Bonus -> Testing & Docs -> Deployment), with visual review and approval between each phase.
- `server/` was never modified.
