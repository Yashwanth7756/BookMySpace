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
GET    /api/bookings/calendar            (All authenticated)
GET    /api/bookings/:id
POST   /api/bookings/:id/approve         (HOD/PRINCIPAL/INCHARGE)
POST   /api/bookings/:id/reject          (HOD/PRINCIPAL/INCHARGE)
POST   /api/bookings/:id/cancel          (ORGANIZER, owns booking)
POST   /api/bookings/:id/reschedule      (ORGANIZER, owns booking)

GET    /api/approvals/pending            (HOD/PRINCIPAL/INCHARGE)
GET    /api/approvals/history            (HOD/PRINCIPAL/INCHARGE)

GET    /api/notifications
PATCH  /api/notifications/read-all
PATCH  /api/notifications/:id/read

GET    /api/admin/users                  (ADMIN)
POST   /api/admin/users                  (ADMIN)
GET    /api/admin/stats                  (ADMIN)
GET    /api/admin/reports                (ADMIN)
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

## UI Design — "Campus Line"

### Visual Identity & Design Choices
- **Concept ("Campus Line")**: BookMySpace is designed as a campus transit system where every venue is a colour-coded metro line, every booking is a ticket/pass, and approvals move along a 5-stop route (`Organizer → HOD → Principal → Venue In-charge → Confirmed`).
- **Tactile Neo-Print Craft**: Warm paper background (`#F6F1E7`), deep ink typography (`#151A2D`), thick `2px` ink outlines, flat offset shadows (`shadow-ink`), and `12–16px` rounded corners—avoiding generic dark-mode purple/indigo gradients.
- **Typography**: `Bricolage Grotesque` (expressive display headings), `DM Sans` (clean UI & forms), and `IBM Plex Mono` (tabular timestamps, room codes, and ticket IDs) loaded via Google Fonts in `client/index.html`.
- **Accessibility & Motion**: AA-contrast ink/paper pairings with visible `:focus-visible` rings, explicit text labels alongside every status colour, `375px` mobile responsiveness, and `@media (prefers-reduced-motion: reduce)` support.

### Palette & Tokens (`client/DESIGN.md` & `client/tailwind.config.ts`)
- **Paper & Ink**: `paper` (`#F6F1E7`), `paper-card` (`#FFFDF9`), `ink` (`#151A2D`), `ink-muted` (`#4A5168`)
- **Venue Metro Lines**:
  - **Main Auditorium**: Tomato (`#E4572E`)
  - **Seminar Hall 1**: Teal (`#17A2A2`)
  - **Seminar Hall 2**: Mustard (`#F2B134`)
  - **Conference Hall**: Violet (`#6C4AB6`)
- **Status Colours**:
  - **Available**: Green (`#15803D`)
  - **Pending**: Amber (`#B45309`)
  - **Booked / Confirmed**: Ink / Red (`#151A2D` / `#C81E1E`)

### Signature Frontend Features
1. **Scroll-Driven Landing Page (`LandingPage.tsx` at `/`)**: Lazy-loaded public story powered by `gsap` (`ScrollTrigger`) and `lenis` smooth scrolling—a metro route line draws and a train marker advances through `Pick a venue → Request → Three approvals → Confirmed`.
2. **Campus Line Map (`CampusMap.tsx`)**: Interactive SVG transit schematic showing each venue line and station with live IST status, capacity, and next free slot.
3. **Venue Day Board (`DayBoardPage.tsx` at `/board`)**: All venues as rows on an `08:00–22:00` IST axis; drag across free time to prefill a booking or get inline clash feedback.
4. **Approval Route Tracker (`StatusTimeline.tsx`)**: 5-stop metro route on Booking Detail showing completed approvers, times, comments, a pulsing current stop (`Waiting on <role>`), or a red rejection stop with reason and Resubmit button.
5. **Event Pass Ticket (`EventTicket.tsx`)**: Confirmed bookings render as a perforated transit-style event pass with venue colour band, mono timestamps, and a locally generated SVG QR code (`client/src/utils/qrSvg.ts`).
6. **Approver Decision Deck (`ApproverDashboard.tsx`)**: Stacked pending request cards with capacity-fit meter, clash warnings, Approve / Reject (min 5-char reason), and keyboard shortcuts (`A` approve, `R` reject, `↑`/`↓` navigate).
7. **Door Panel (`DoorPanelPage.tsx` at `/panel/:venueId`)**: Standalone departure-board display (no sidebar) with flip-digit styling, `"FREE NOW"` / `"IN USE UNTIL HH:MM"`, next 3 events today, and 30s auto-refresh.
8. **Role-Aware Shell (`Navbar.tsx`, `Sidebar.tsx`)**: Top bar with role chip, 30s-polling notification bell, and role-scoped navigation.

### Libraries Added & Credits
- **`gsap` (`3.12.7`) & `lenis` (`1.1.20`)**: Used exclusively on the lazy-loaded public landing page (`LandingPage.tsx`) for `ScrollTrigger` route-drawing and smooth scroll, keeping the main authenticated app bundle lean.
- **Original Components**: All SVG transit maps, perforated event pass (`EventTicket.tsx`), Reed-Solomon SVG QR encoder (`qrSvg.ts`), drag-to-book Day Board, and UI primitives were written original to this repository.
