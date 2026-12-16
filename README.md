# MOVA — Last-Mile Delivery & Dispatch Operations Platform

MOVA is a full-stack last-mile logistics operations console built with **React 19, TypeScript, Vite, Tailwind CSS v4, Node.js, Express, MongoDB Atlas, Mongoose 9, and Zod 4**. It coordinates the complete operational lifecycle—from order intake and fleet readiness to atomic resource dispatch, multi-stop route execution, incident triage, and multi-range operational analytics.

**Live Production Demo:** [https://mova-operations.vercel.app](https://mova-operations.vercel.app/)

---

## Product Walkthrough Video

[![MOVA Product Walkthrough](docs/assets/brag.jpg)](https://github.com/user-attachments/assets/fcf3ecf2-4bf1-45c3-9503-21e450ac28a0)

*Click the poster above to watch the 80-second walkthrough ([direct video link](https://github.com/user-attachments/assets/fcf3ecf2-4bf1-45c3-9503-21e450ac28a0) · [GitHub Release v1.0.0-demo](https://github.com/17Krish1707/MOVA/releases/tag/v1.0.0-demo)) covering the landing entry, live KPI overview, delivery lifecycle, fleet management, transactional dispatch, multi-stop routes, incident triage, and operational analytics.*

---

## Problem Statement

Last-mile delivery teams often struggle with fragmented spreadsheets, stale dashboard counters, and race conditions where two dispatchers assign the same driver or vehicle to different orders simultaneously. MOVA solves this by enforcing:

- **Single source of truth:** All dashboard KPIs and analytics are derived directly from MongoDB documents—no hardcoded operational counters.
- **Transactional resource integrity:** Dispatch and multi-stop route creation run inside MongoDB Atlas `session.withTransaction()` blocks to prevent double-booking drivers or vehicles.
- **Strict API & schema boundaries:** Zod 4 validates every payload, rejects assignment-field bypasses on order creation/updates, and enforces valid state transitions.

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 4, TypeScript, Zod 4, Helmet, `express-rate-limit` |
| **Database & Sessions** | MongoDB Atlas, Mongoose 9, `express-session` + MongoDB session store (`connect-mongo`), `bcryptjs` |
| **Hosting & Routing** | Vercel (Frontend + `/api/:path*` same-origin external rewrite) → Render (Express API) → MongoDB Atlas (`mova_demo`) |

```mermaid
flowchart LR
  Browser["Browser (React 19 + Vite)"] -->|"Same-origin /api/* + HttpOnly Cookie + X-CSRF-Token"| Vercel["Vercel Edge Rewrite"]
  Vercel -->|"/api/:path*"| Render["Render Web Service (Express + Helmet + Zod + RBAC)"]
  Render -->|"Mongoose 9 + ACID Transactions"| Atlas["MongoDB Atlas (mova_demo)"]
```

---

## Core Operational Modules

1. **Operations Control Room (Overview)**
   - Live KPIs derived from database records via `useMemo` (`Pending Dispatch`, `Active Deliveries` = `in_transit + delayed`, `Delivered`, `Delayed`, and `Completion Rate` excluding cancellations).
   - Recent deliveries manifest, compact fleet availability summary, and open incidents summary.
2. **Delivery Management (`Orders`)**
   - Full CRUD with unique, uppercase-normalized, MongoDB-indexed `trackingCode` (`MOV-DEMO-*` in the public sandbox).
   - Search and filter by status, priority, city, or tracking code.
   - Strict `PATCH` validation blocking direct transitions into `in_transit` or assignment-field tampering.
   - **Delay Status Semantics:** Distinguishes manual delays (`manualDelayActive`) from incident-driven delays (`incidentDelayMinutes > 0`). Assigning or routing a delayed delivery preserves `delayed` status; resolving an incident removes only its delay contribution without erasing a separate manual delay (and vice versa), restoring `in_transit` (if assigned) or `pending` (if unassigned) only when both clear.
3. **Drivers & Vehicles Fleet**
   - Database-backed drivers (unique indexed `phone`, status `available | on_delivery | resting | offline`, battery telemetry, rating, and `dropsCompletedToday`).
   - Database-backed vehicles (normalized unique `plateNumber`, type `Electric Van | Cargo Bike | EV Truck | Standard Van`, payload capacity, `idle | active | maintenance`).
   - Soft deactivation (`PATCH .../deactivate`) preserves historical delivery and route audit references.
4. **Transactional Dispatch**
   - `POST /api/deliveries/:id/assign` atomically verifies delivery eligibility plus active/available driver and active/idle vehicle, claims both resources inside a MongoDB transaction, and transitions the delivery to `in_transit`.
   - `POST /api/deliveries/:id/unassign` and terminal delivery transitions (`delivered` / `cancelled`) safely release driver and vehicle resources.
5. **Multi-Stop Routes & Stops**
   - Route-first multi-stop dispatch (`POST /api/routes`) claims one driver and vehicle once for an ordered list of pending/delayed deliveries.
   - Supports stop sequence reordering (`PATCH /api/routes/:id/stops/reorder`), route start (`PATCH /api/routes/:id/start`), ordered stop completion (`PATCH /api/routes/:id/stops/:deliveryId/complete`), explicit stop skipping (`PATCH /api/routes/:id/stops/:deliveryId/skip`), and full route cancellation (`PATCH /api/routes/:id/cancel`).
   - Cancelling a delivery on an active route automatically marks its route stop `skipped` (preserving audit reason/timestamp) and closes the route as `completed` (if at least one stop completed) or `cancelled` (if all stops were skipped), releasing resources only when no other active work uses them.
6. **Incident Management & ETA Impact**
   - Log exceptions (`Traffic Delay`, `Customer Unavailable`, `Vehicle Malfunction`, `Address Error`) scoped to a specific delivery, an active route (affecting all pending stops), or general operations, with an explicit dispatcher-entered `estimatedDelayMinutes` (`0–1440`).
   - Delivery ETAs preserve an immutable `originalEta` baseline and deterministically recompute the adjusted `eta` across all open incidents without cumulative drift. Resolving an incident removes only its delay contribution.
   - `PATCH /api/incidents/:id/resolve` transitions incidents to an immutable `resolved` audit state.
7. **Operational Analytics**
   - Server-side MongoDB aggregation pipelines filtered by UTC `createdAt` windows (`7d`, `30d`, `90d`, `all`) alongside live fleet activation/status snapshots, route `cancelled`/`skipped` stop metrics, open incident delay minutes, daily deliveries created, top drivers, and active vehicle utilization.

---

## Security, Authentication & API Design

- **Session-Based Authentication:** Server-managed `express-session` persisted in MongoDB Atlas (`HttpOnly` cookies, `Secure` in production, `SameSite=Lax` via Vercel same-origin `/api/*` rewrite, 8-hour lifetime, session ID regeneration on login, and server-side session destruction on logout).
- **CSRF Protection:** Synchronized per-session CSRF tokens (`GET /api/auth/csrf`) required via `X-CSRF-Token` on state-changing requests—including `POST /api/auth/login` and `POST /api/auth/demo`—with token rotation on login.
- **Role-Based Access Control (RBAC):**
  - `admin`: Full access, including staff-user management (`/api/users`).
  - `dispatcher`: Operational access (deliveries, dispatch, routes, and incidents), but cannot manage driver/vehicle master data, delete deliveries/routes, or manage users.
  - `demo`: Interactive public recruiter role with operational workflow access on the isolated `mova_demo` database, explicitly blocked (`403`) from `/api/users*` and user/role management.
  - `viewer`: Read-only role with centralized mutation denial.
- **API Hardening:** Helmet security headers, strict exact-origin `CORS_ORIGIN` allowlist (no wildcard with credentials), `Cache-Control: no-store` on API responses, and tiered `express-rate-limit` windows for general traffic, login, demo entry, and write endpoints.

---

## Application Screenshots

| Landing & Entry | Operations Overview |
| :---: | :---: |
| ![MOVA Landing Page](docs/assets/screens/01-landing.png) | ![MOVA Overview Dashboard](docs/assets/screens/02-dashboard.png) |

| Orders & Tracking | Transactional Dispatch |
| :---: | :---: |
| ![MOVA Orders Table](docs/assets/screens/03-deliveries.png) | ![MOVA Dispatch Modal](docs/assets/screens/04-dispatch.png) |

| Drivers Fleet | Vehicles Fleet |
| :---: | :---: |
| ![MOVA Drivers View](docs/assets/screens/05-drivers.png) | ![MOVA Vehicles View](docs/assets/screens/06-vehicles.png) |

| Multi-Stop Routes | Incident Triage | Operational Analytics |
| :---: | :---: | :---: |
| ![MOVA Routes View](docs/assets/screens/07-routes.png) | ![MOVA Incidents View](docs/assets/screens/08-incidents.png) | ![MOVA Analytics View](docs/assets/screens/09-analytics.png) |

---

## Recruiter Demo Instructions

1. Visit **[https://mova-operations.vercel.app](https://mova-operations.vercel.app/)**.
2. Click **Open Workspace** (no registration or password required) to start a `demo` session backed by the isolated **`mova_demo`** MongoDB Atlas database (`26` synthetic deliveries `MOV-DEMO-0001`–`MOV-DEMO-0026`, `8` drivers, `8` vehicles, `4` routes, `6` incidents).
3. You can freely create, edit, dispatch, route, and resolve operational records in the sandbox.

> **Shared Demo Disclosure:** `mova_demo` is a shared public portfolio sandbox separate from the private `/mova` database. Please avoid deleting or cluttering the seeded `MOV-DEMO-*` records unnecessarily. Staff login is available separately at `/staff`.

---

## Local Setup & Environment Variables

### 1. Install Dependencies

```bash
npm install
npm --prefix server install
```

### 2. Configure Environment Files

Copy the templates (never commit `.env` or `server/.env`):

```bash
cp .env.example .env
cp server/.env.example server/.env
```

**Frontend (`.env`):**
- `VITE_API_URL` — `http://localhost:5000` locally, or `same-origin` in production behind Vercel's `/api/:path*` rewrite.

**Backend (`server/.env`):**
- `PORT` — API port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `MONGODB_URI` — MongoDB connection string (required in production; local dev falls back cleanly if unset)
- `SESSION_SECRET` — Strong random secret for Express sessions (validated at production startup)
- `CORS_ORIGIN` — Comma-separated exact allowed browser origins (e.g., `http://localhost:5173`)
- `TRUST_PROXY` — Proxy hop count (`1` behind Vercel/Render reverse proxy)
- `CROSS_SITE_COOKIES` — `false` for same-origin Vercel rewrite
- `DEMO_USER_EMAIL` — Seeded demo user email (`demo-viewer@mova.demo`)
- `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_MAX`, `DEMO_RATE_LIMIT_MAX`, `WRITE_RATE_LIMIT_MAX` — Optional rate-limit overrides

### 3. Run Locally

```bash
# Run frontend (Vite :5173) and backend (Express :5000) together
npm run dev:all
```

### 4. Production Build, Regression Tests & Lint

```bash
npm run build                         # Type-check & build frontend -> dist/
npm run lint                          # Run oxlint across frontend
npm run server:build                  # Compile Express backend -> server/dist/
npm --prefix server run test:regression  # Run operational & edge-case regression suite
```

---

## Verified Testing & Performance Results

All checks below were executed against the live production deployment (`https://mova-operations.vercel.app/`):

- **Production API Operational QA:** **47 / 47 checks passed** (auth/CSRF, dashboard consistency, delivery CRUD + duplicate rejection + bypass blocking, driver & vehicle CRUD + deactivation, transactional dispatch + conflict rejection + release, multi-stop route reorder/start/stop-completion, incident triage + resolved lock, multi-range analytics, and cleanup).
- **Headless Chrome UI Verification:** **13 / 13 checks passed** across Landing, Interactive Workspace, Overview, Orders, Dispatch Modal, Drivers, Vehicles, Routes, Incidents, Analytics, `/staff` login, and `390px` mobile layouts (`0` page errors, `0` horizontal overflow).
- **Repeated Lighthouse Lab Audits** *(3 desktop + 3 mobile runs on the public landing page `/`—synthetic lab measurements, not field CrUX data or the authenticated multi-tab workspace)*:
  - **Performance:** **99** median Desktop (`99–100`) · **99** median Mobile (`99`)
  - **Accessibility:** **95** · **Best Practices:** **96** · **SEO:** **91**
  - **Core Web Vitals (lab medians):** Desktop LCP `698.0 ms`, CLS `0.0018`, TBT `0 ms` | Mobile LCP `1,634.6 ms`, CLS `0.0006`, TBT `0 ms`
- **Production Frontend Bundle (`npm run build`):** **111.56 kB gzipped** total (`102.65 kB` gzip JS + `8.91 kB` gzip CSS; `461.40 kB` raw).
- **Backend & Aggregation Timing (End-to-End Client-to-Cloud RTT):** Measured from local client through Vercel Edge rewrite → Render → MongoDB Atlas (`2` warm-up + `15` sequential requests per endpoint; `0` errors):
  - `/api/health`: `161.1 ms` p50 / `349.0 ms` p95
  - Operational CRUD lists: `279.3–345.9 ms` p50 / `323.7–470.5 ms` p95
  - `/api/analytics` (`7d`, `30d`, `90d`, `all`): `284.2–295.3 ms` p50 / `313.9–480.6 ms` p95
  - Conservative concurrency (`concurrency=4`, `n=16`, `0` errors): `/api/deliveries` `325.7 ms` p50, `/api/analytics?range=all` `498.4 ms` p50.
  - *Note:* These timings represent full end-to-end internet round-trip latency across the hosted proxy/API/database stack, not isolated server execution time.
