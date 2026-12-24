# Architecture

React and TypeScript with Vite, Tailwind and TanStack Query. FastAPI serves the production bundle and API on loopback. SQLite stores JSON by field. PATCH only changed fields. Concurrent edits to the same field from multiple tabs are last-write-wins. No authentication, so keep the service on loopback.

The dashboard reads Hacker News RSS through /api/news. Cache successful results for 15 minutes. Manual refresh has a 30-second cooldown. Feed failures leave writing and task management available. No scheduled polling when the browser is closed.
