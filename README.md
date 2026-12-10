# BookMySpace — College Event & Venue Booking System

A full-stack MERN + TypeScript application for managing college event venue bookings with a 5-role sequential approval workflow.

## Tech Stack

- **Frontend**: React 18 + TypeScript, Vite, Tailwind CSS v3, React Router v6, Axios
- **Backend**: Node.js + Express + TypeScript, MongoDB + Mongoose
- **Auth**: JWT (HS256)
- **Validation**: Zod
- **Testing**: Vitest + Supertest

## Project Structure

```
BookMySpace/
├── client/          # Vite React app
├── server/          # Express API
├── docker-compose.yml
├── .env.example
└── README.md
```

## Prerequisites

- Node.js >= 18
- Docker & Docker Compose (for MongoDB replica set)

## Setup

### 1. Clone & install dependencies

```bash
# Install server deps
cd server && npm install

# Install client deps
cd ../client && npm install
```

### 2. Configure environment

```bash
# Copy and fill in env files
cp .env.example server/.env
# Edit server/.env with your values
```

### 3. Start MongoDB (replica set required for transactions)

```bash
docker-compose up -d
# Wait ~10 seconds for replica set initialization
```

### 4. Seed the database

```bash
cd server
npm run seed
```

### 5. Run the apps

```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Test Logins

All accounts use password: **`Password123!`**

| Role | Email | Department | Notes |
|------|-------|-----------|-------|
| Admin | `admin@college.edu` | — | Manages venues & users |
| Organizer (CS) | `organizer.cs@college.edu` | Computer Science | Books events |
| Organizer (EC) | `organizer.ec@college.edu` | Electronics | Books events |
| HOD (CS) | `hod.cs@college.edu` | Computer Science | 1st approver for CS dept |
| HOD (EC) | `hod.ec@college.edu` | Electronics | 1st approver for EC dept |
| Principal | `principal@college.edu` | — | 2nd approver (all depts) |
| Incharge (Auditorium) | `incharge.aud@college.edu` | — | Approves Main Auditorium bookings |
| Incharge (Halls) | `incharge.halls@college.edu` | — | Approves Seminar/Conference halls |

---

## Approval Workflow

```
Organizer submits → PENDING_HOD
  → HOD approves  → PENDING_PRINCIPAL
    → Principal approves → PENDING_INCHARGE
      → Incharge approves → CONFIRMED
  Any stage rejects → REJECTED (organizer sees who & why)
  Organizer can cancel any pending booking → CANCELLED
```

**Rules enforced server-side:**
- HOD only sees bookings from their own department
- Venue Incharge only sees bookings for venues they manage
- Each stage can only act when the booking is in the correct status
- Admin cannot approve any stage

---

## API Reference

```
POST   /api/auth/login
GET    /api/auth/me

GET    /api/venues
POST   /api/venues                       (ADMIN)
PATCH  /api/venues/:id                   (ADMIN)
GET    /api/venues/:id/availability?date=

POST   /api/bookings                     (ORGANIZER)
GET    /api/bookings/mine                (ORGANIZER)
GET    /api/bookings/:id
POST   /api/bookings/:id/approve         (HOD/PRINCIPAL/INCHARGE)
POST   /api/bookings/:id/reject          (HOD/PRINCIPAL/INCHARGE)
POST   /api/bookings/:id/cancel          (ORGANIZER, owns booking)

GET    /api/approvals/pending            (HOD/PRINCIPAL/INCHARGE)
GET    /api/approvals/history            (HOD/PRINCIPAL/INCHARGE)

GET    /api/notifications
PATCH  /api/notifications/:id/read

GET    /api/admin/users                  (ADMIN)
POST   /api/admin/users                  (ADMIN)
GET    /api/admin/stats                  (ADMIN)
```

---

## Running Tests

```bash
cd server && npm test
```

**Test coverage:**
- Overlap rejection (same venue, overlapping times)
- Adjacent slots allowed (10–12 and 12–14)
- Out-of-order approval blocked
- Wrong-role approval blocked
- Rejection reason required
- Admin cannot approve
- Concurrent booking race condition

---

## Seed Venues

| Venue | Capacity | Incharge |
|-------|----------|---------|
| Main Auditorium | 1000 | incharge.aud@college.edu |
| Seminar Hall 1 | 150 | incharge.halls@college.edu |
| Seminar Hall 2 | 100 | incharge.halls@college.edu |
| Conference Hall | 50 | incharge.halls@college.edu |

---

## UI Design

### Visual Identity & Design Choices
- **Theme ("Campus Paper & Crimson Crest")**: Warm archival paper surfaces paired with deep charcoal ink and a scholarly crimson college-crest accent, replacing generic dark-mode purple/indigo dashboards.
- **Typography**: `Fraunces` (editorial serif for display headings and room panels), `Plus Jakarta Sans` (humanist sans-serif for forms and controls), and `JetBrains Mono` (tabular time axes `08:00–22:00` and timestamps) loaded via Google Fonts in `client/index.html`.
- **Accessibility & Motion**: AA-contrast text/badge pairings with visible `:focus-visible` crimson rings, text labels accompanying every status colour, 375px mobile responsiveness, and `@media (prefers-reduced-motion: reduce)` fallbacks.

### Palette (Tailwind Tokens in `client/tailwind.config.ts`)
- **Paper Surfaces**: `paper-50` (`#FAF7F2`), `paper-100` (`#F3EDE2`), `paper-200` (`#E6DDD0`), `paper-300` (`#D4C7B4`)
- **Ink Typography**: `ink-900` (`#1B1A1E`), `ink-700` (`#3D3B44`), `ink-500` (`#5C5866`), `ink-400` (`#7D7888`)
- **College Crest Accent**: `crest-600` (`#8B1E2D`), `crest-700` (`#6E1522`), `crest-50` (`#FDF2F4`), paired with `brass-50` (`#FEF8EC`) / `brass-600` (`#A66E12`)
- **Consistent Status Colours**:
  - **Available**: Emerald green (`emerald-50` / `emerald-800`)
  - **Pending**: Warm amber (`amber-50` / `amber-900`)
  - **Booked / Confirmed**: Slate blue (`sky-50` / `sky-900`)
  - **Rejected**: Crimson red (`red-50` / `red-800`)

### Signature Frontend Features
1. **Interactive Campus Map (`CampusMap.tsx`)**: Architectural SVG schematic of the college quad (Main Auditorium, Seminar Hall 1, Seminar Hall 2, Conference Hall) colored by live IST status with hover/focus/tap inspection of capacity and next free slot.
2. **Venue Day Board (`DayBoardPage.tsx` at `/board`)**: All active venues as rows across an `08:00–22:00` IST axis with date switching, drag-across-free-time booking prefill, and inline clash warnings.
3. **Approval Journey Tracker (`StatusTimeline.tsx`)**: Horizontal route on desktop and vertical on mobile (`Organizer → HOD → Principal → Venue In-charge → Confirmed`), showing completed approver details, pulsing current stage (`Waiting on ...`), and rejection reason + Resubmit action.
4. **Approver Decision Cards (`ApproverDashboard.tsx`)**: Pending queue cards with capacity-fit meter, inline rejection reason box (`>= 5` chars), and keyboard shortcuts (`↑`/`↓` navigate, `A` approve, `R` reject).
5. **Door Panel (`DoorPanelPage.tsx` at `/panel/:venueId`)**: Standalone full-screen hall display (no sidebar) showing `"Free Now"` / `"In Use Until HH:MM"`, next 3 events today, 30s auto-refresh, and a `"Show QR link"` modal powered by a zero-dependency pure TypeScript SVG QR encoder (`client/src/utils/qrSvg.ts`).
6. **Smart Venue Finder (`VenueListPage.tsx`)**: Fuzzy-ish name/location search, minimum capacity filter, multi-select facility chips, and live `"Free at this time"` availability filtering.
7. **Polish & Role-Aware Navigation**: Skeleton loaders, empty states, dismissible per-role onboarding hints (`OnboardingBanner.tsx`), 30s notification polling, and role-scoped menus + coloured role badges.

### Credits
- All SVG campus schematics, Reed-Solomon SVG QR encoder (`qrSvg.ts`), drag-to-book timeline, and UI components were written original to this repository with no external UI templates or third-party component libraries copied.
