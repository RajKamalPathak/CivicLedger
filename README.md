# CivicLedger — Civic & Campus Issue Ledger (MERN Stack)

**CivicLedger** replaces untracked WhatsApp complaints and spreadsheet backlogs with a map-first, verifiable civic & campus issue ledger featuring:

- **50-Meter Proximity Deduplication Engine:** Real-time MongoDB `$geoNear` radar (`POST /api/issues/check-nearby`) + server-side `409 NEARBY_DUPLICATE_FOUND` guard inside `POST /api/issues` so nearby duplicate reports merge into upvotes on the existing ticket.
- **Mandatory Proof-of-Resolution Enforcement:** Express state machine (`open → acknowledged → in_progress → resolved`) strictly rejects closing a ticket as `resolved` unless an **After** photo and min 10-character resolution notes are attached.
- **Interactive Before/After Proof Viewer:** Split-screen draggable comparison slider & side-by-side audit inspector on every resolved ticket.
- **MongoDB `$facet` Telemetry:** Live operational KPIs, 14-day intake vs. resolution velocity, category breakdown, and hotspot zone analytics.
- **Render Cold-Start Resilience:** Automatic status banner if the free-tier API takes >3.5s to respond.

---

## Monorepo Structure

```text
├── client/          # React + Vite + Leaflet + Recharts (Deploy root: Vercel)
├── server/          # Node.js + Express + Mongoose + Cloudinary (Deploy root: Render)
├── render.yaml      # Render Blueprint for backend web service
├── README.md        # Architecture overview & local setup
└── DEPLOYMENT.md    # Step-by-step Atlas + Cloudinary + Render + Vercel guide
```

---

## Local Setup

### 1. Configure Environment Variables
```powershell
Copy-Item server\.env.example server\.env
```
Edit `server\.env` and set `MONGODB_URI` (your MongoDB Atlas connection string or local MongoDB URI, e.g., `mongodb://127.0.0.1:27017/civicledger`) and `JWT_SECRET`.
*(Optional)* Copy `client\.env.example` to `client\.env` if you want to override the Vite proxy.

### 2. Install All Dependencies (Root, Server & Client)
```powershell
npm run install-all
```

### 3. Seed Realistic Demo Data
```powershell
npm run seed:reset
```

### 4. Run Both Server & Client Together
```powershell
npm run dev
```
- **Frontend:** `http://localhost:5173` (or `http://127.0.0.1:5173`)
- **Backend API:** `http://localhost:5000/api/health`

---

## Demo Accounts & Live 50m Deduplication Test Coordinates

### Seeded Accounts (`npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Reporter** | `reporter@civicledger.demo` | `Demo@1234` |
| **Reporter 2** | `student2@civicledger.demo` | `Demo@1234` |
| **Maintenance Admin** | `admin@civicledger.demo` | `Admin@1234` |

### Exact Test Coordinates for 50m Deduplication
To trigger the 50m proximity deduplication modal immediately on `/report`:
- **Hostel Block B Cluster:** Latitude `13.03580`, Longitude `77.59700` (matches active tickets `CL-2026-0001`, `CL-2026-0002`, `CL-2026-0003` within 5–25 meters).
- **Indiranagar 100ft Rd Cluster:** Latitude `12.97840`, Longitude `77.64080` (matches `CL-2026-0004` & `CL-2026-0005`).
- **Campus Main Gate Cluster:** Latitude `13.03420`, Longitude `77.59550` (matches `CL-2026-0006` & `CL-2026-0007`).
