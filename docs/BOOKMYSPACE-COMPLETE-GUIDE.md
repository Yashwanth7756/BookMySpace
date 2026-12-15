# BookMySpace — Complete Project Reference & Technical Guide

**BookMySpace** is a full-stack MERN + TypeScript college event and venue booking system built as a monorepo (`/client` and `/server`). It manages campus venue discovery, live slot availability, conflict-free scheduling, a strictly sequential 3-stage academic approval workflow, rescheduling, utilization analytics, and official PDF confirmations.

> **Tip (Export to PDF):** Open this file in VS Code Markdown Preview or a browser and use **Print → Save as PDF** for a clean single-document PDF handbook.

---

## 1. Project Overview & Features (Phase 1 + Phase 2)

### Core Capabilities
- **5 Role-Based Experiences**: `ORGANIZER`, `HOD`, `PRINCIPAL`, `VENUE_INCHARGE`, and `ADMIN` — each with role-scoped menus, dashboards, and server-enforced API permissions.
- **Strictly Sequential 3-Stage Approval Pipeline**:
  1. Organizer submits request → `PENDING_HOD`
  2. Department HOD approves → `PENDING_PRINCIPAL`
  3. Principal approves → `PENDING_INCHARGE`
  4. Assigned Venue In-charge approves → `CONFIRMED`
  - Any stage can **reject** with a mandatory reason (`>= 5` characters) → `REJECTED`.
  - Organizers can **cancel** pending requests (`CANCELLED`), **resubmit** rejected requests (`previousBookingId`), or **reschedule** active/confirmed requests (`POST /api/bookings/:id/reschedule`).
  - `ADMIN` manages users and venues **only** and is strictly blocked from approving, rejecting, or skipping any stage.
- **Race-Safe Overlap Detection**: Uses real time-range overlap (`existingStart < newEnd && existingEnd > newStart`) inside a MongoDB transaction serialized per venue via `Venue.bookingLockSeq`, so two simultaneous requests for the same slot can never both succeed.
- **Signature Campus UI & Phase 2 Tools**:
  - **Interactive Campus Map** (`/dashboard`)
  - **Venue Day Board** (`/board`, `08:00–22:00` IST drag-to-book matrix)
  - **Campus Calendar** (`/calendar`, Month / Week / Day views)
  - **Smart Venue Finder** (`/venues`, fuzzy-ish search, capacity, facilities, "Free at this time")
  - **Door Panel Kiosk Display** (`/panel/:venueId`, full-screen live status + 30s auto-refresh + in-browser SVG QR code)
  - **Approval Journey Tracker** (`/bookings/:id`, horizontal desktop / vertical mobile 5-stop route)
  - **Approver Decision Cards** (`/approvals`, capacity-fit bar + keyboard shortcuts `↑`/`↓`/`A`/`R`)
  - **Utilization & Department Reports** (`/admin/reports`, utilization %, 6-month trend, department breakdown, CSV export)
  - **PDF Booking Confirmation Pass** (client-side binary PDF 1.4 download for `CONFIRMED` bookings)
  - **In-App Notifications** (bell dropdown, `/notifications`, unread filter, mark-all-read, 30s polling)

---

## 2. Tech Stack & Package Versions

### Backend (`/server/package.json`)
| Package | Version | Purpose |
|---|---|---|
| `express` | `^4.19.2` | REST API server & middleware routing |
| `mongoose` | `^8.4.0` | MongoDB ODM, schemas, indexes, ACID transactions |
| `typescript` | `^5.4.5` | Strict static typing (`strict: true`, CommonJS output to `dist/`) |
| `zod` | `^3.23.8` | Request body & environment variable validation |
| `jsonwebtoken` | `^9.0.2` | Stateless JWT authentication (`HS256`) |
| `bcryptjs` | `^2.4.3` | Pure-JS password hashing (`saltRounds = 12` in seed/admin) |
| `cors` | `^2.8.5` | Cross-origin resource sharing for `CLIENT_ORIGIN` |
| `dotenv` | `^16.4.5` | `.env` loading |
| `vitest` | `^1.6.0` | Automated unit, concurrency & integration test runner |
| `supertest` | `^7.0.0` | HTTP integration testing against Express `app` |
| `mongodb-memory-server` | `^10.0.0` | `MongoMemoryReplSet` for transaction-capable tests & dev fallback |

### Frontend (`/client/package.json`)
| Package | Version | Purpose |
|---|---|---|
| `react` / `react-dom` | `^18.3.1` | Component UI & context state |
| `typescript` | `^5.4.5` | Strict static typing |
| `vite` | `^8.4.1` | Dev server (port `5173`, `/api` proxy to `localhost:5000`) & bundler |
| `tailwindcss` | `^3.4.4` | Utility CSS with custom Campus Paper & Crimson Crest tokens |
| `react-router-dom` | `^7.18.7` | Client routing (`ProtectedRoute`, `AppLayout`, standalone `/panel/:venueId`) |
| `axios` | `^1.7.2` | HTTP client with JWT request & `401` response interceptors |
| `date-fns` | `^3.6.0` | Calendar interval & date formatting utilities |
| `react-hot-toast` | `^2.4.1` | Non-blocking success/error toast notifications |

---

## 3. Monorepo Folder Structure & File Responsibilities

```text
BookMySpace/
├── .env.example                        # Template for server/.env
├── .gitignore                          # Excludes node_modules, dist, .env, logs, caches
├── docker-compose.yml                  # MongoDB 7 replica set (rs0) + auto rs.initiate
├── README.md                           # Quickstart, test logins, API summary, UI design notes
├── docs/
│   ├── 01-project-overview-and-phase1.md
│   ├── 02-tech-stack-architecture-and-code-walkthrough.md
│   └── BOOKMYSPACE-COMPLETE-GUIDE.md   # This master reference document
├── server/
│   ├── package.json                    # Scripts: dev, build, start, seed, test
│   ├── tsconfig.json                   # Strict TS config (src/**/* -> dist/)
│   ├── vitest.config.ts                # Node env, 30s test / 60s hook timeout
│   └── src/
│       ├── index.ts                    # Express app, CORS, /health & /api/health, route mounting
│       ├── config/
│       │   ├── env.ts                  # Zod-validated env config (+ NODE_ENV=test defaults)
│       │   └── db.ts                   # Mongoose connection + dev MongoMemoryReplSet fallback
│       ├── models/
│       │   ├── User.ts                 # User schema & 5-role enum
│       │   ├── Venue.ts                # Venue schema + bookingLockSeq lock field
│       │   ├── Booking.ts              # Booking schema, BLOCKING_STATUSES, compound index
│       │   ├── Approval.ts             # Append-only Approval audit schema (APPROVED|REJECTED|RESCHEDULED)
│       │   └── Notification.ts         # Per-user notification schema + index
│       ├── middleware/
│       │   ├── auth.ts                 # authenticate(): verifies Bearer JWT -> req.user
│       │   └── requireRole.ts          # requireRole(...roles): returns 403 if role disallowed
│       ├── validators/
│       │   ├── auth.validators.ts      # loginSchema
│       │   ├── venue.validators.ts     # createVenueSchema, updateVenueSchema
│       │   ├── booking.validators.ts   # createBookingSchema, approvalSchema, rejectionSchema, rescheduleBookingSchema
│       │   └── admin.validators.ts     # createUserSchema
│       ├── services/
│       │   ├── auth.service.ts         # loginService()
│       │   ├── venue.service.ts        # getAllVenues, getVenueById, createVenue, updateVenue, getVenueAvailability
│       │   ├── booking.service.ts      # createBooking, getMyBookings, getBookingById, cancelBooking, rescheduleBooking, getCalendarBookings
│       │   ├── approval.service.ts     # getPendingForUser, approveBooking, rejectBooking, getApprovalHistory, getApprovalHistoryForUser
│       │   └── notification.service.ts # createNotification() (session-aware)
│       ├── controllers/
│       │   ├── auth.controller.ts      # login, getMe
│       │   ├── venue.controller.ts     # listVenues, getVenue, createVenueHandler, updateVenueHandler, getAvailability
│       │   ├── booking.controller.ts   # createBookingHandler, getMyBookingsHandler, getBookingByIdHandler, approveHandler, rejectHandler, cancelHandler, rescheduleHandler, getCalendarBookingsHandler
│       │   ├── approval.controller.ts  # getPendingHandler, getApproverHistoryHandler
│       │   ├── notification.controller.ts # getNotificationsHandler, markReadHandler, markAllReadHandler
│       │   └── admin.controller.ts     # listUsersHandler, createUserHandler, getStatsHandler, getReportsHandler
│       ├── routes/
│       │   ├── auth.routes.ts
│       │   ├── venue.routes.ts
│       │   ├── booking.routes.ts
│       │   ├── approval.routes.ts
│       │   ├── notification.routes.ts
│       │   └── admin.routes.ts
│       ├── seed/
│       │   ├── seedData.ts             # Reusable seedDatabase() (8 users, 4 venues)
│       │   └── seed.ts                 # CLI seed runner (npm run seed)
│       └── tests/
│           └── booking.test.ts         # Phase 1 + Phase 2 Vitest & Supertest suite
└── client/
    ├── package.json                    # "type": "module", dev/build/preview
    ├── tsconfig.json                   # Strict bundler TS config
    ├── vite.config.ts                  # Port 5173 + /api proxy to localhost:5000
    ├── tailwind.config.ts              # Custom paper, ink, crest, brass palette + Fraunces/Plus Jakarta Sans/JetBrains Mono
    ├── postcss.config.js
    ├── index.html                      # Google Fonts + title
    ├── public/favicon.svg              # Crimson crest SVG favicon
    └── src/
        ├── main.tsx                    # BrowserRouter + Toaster
        ├── index.css                   # Base paper styles, :focus-visible, reduced-motion, .card/.btn-*/.input/.badge
        ├── App.tsx                     # Routes, ProtectedRoute, DashboardRouter, standalone /panel/:venueId
        ├── types/index.ts              # Shared TypeScript interfaces
        ├── api/                        # axios.ts, auth.api.ts, venues.api.ts, bookings.api.ts, notifications.api.ts, admin.api.ts
        ├── context/                    # AuthContext.tsx, NotificationContext.tsx
        ├── utils/
        │   ├── dateHelpers.ts          # Asia/Kolkata formatting, date shifting, minute helpers
        │   ├── statusHelpers.ts        # Status labels, AA badge styles, STAGE_STEPS
        │   ├── availabilityHelpers.ts  # computeLiveVenueStatus(), fuzzyMatchVenue()
        │   ├── qrSvg.ts                # Pure TS Version 1–6 Byte-mode QR SVG generator
        │   └── pdfGenerator.ts         # Pure TS PDF 1.4 binary confirmation pass generator
        ├── components/
        │   ├── ui/                     # Spinner, PageLoader, SkeletonBox, CardSkeletonGrid, StatusBadge, RoleBadge, Modal, EmptyState, OnboardingBanner
        │   ├── layout/                 # Navbar, Sidebar, AppLayout
        │   ├── booking/                # StatusTimeline, RescheduleModal
        │   └── venue/                  # CampusMap, AvailabilityGrid
        └── pages/
            ├── auth/LoginPage.tsx
            ├── organizer/              # OrganizerDashboard, MyBookingsPage, CreateBookingPage, BookingDetailPage
            ├── approver/ApproverDashboard.tsx
            ├── admin/                  # AdminDashboard, UsersPage, ReportsPage
            ├── venue/                  # VenueListPage, VenueDetailPage, DayBoardPage, CalendarPage, DoorPanelPage
            └── notifications/NotificationsPage.tsx
```

---

## 4. Data Models & Workflow State Machine

```mermaid
erDiagram
    User ||--o{ Venue : "inchargeId manages"
    User ||--o{ Booking : "organizerId creates"
    Venue ||--o{ Booking : "venueId hosts"
    Booking ||--o{ Approval : "bookingId logs"
    User ||--o{ Approval : "approverId decides"
    User ||--o{ Notification : "userId receives"
    Booking ||--o{ Notification : "bookingId triggers"
    Booking ||--o| Booking : "previousBookingId links"
```

### Workflow Transitions
```mermaid
flowchart LR
    S["Organizer Submits"] --> HOD["PENDING_HOD (Own Dept HOD)"]
    HOD -->|Approve| PRIN["PENDING_PRINCIPAL"]
    HOD -->|Reject + Reason| REJ["REJECTED"]
    PRIN -->|Approve| INC["PENDING_INCHARGE (Assigned In-charge)"]
    PRIN -->|Reject + Reason| REJ
    INC -->|Approve| CONF["CONFIRMED"]
    INC -->|Reject + Reason| REJ
    HOD -->|Cancel| CAN["CANCELLED"]
    PRIN -->|Cancel| CAN
    INC -->|Cancel| CAN
    CONF -->|Reschedule| HOD
    REJ -->|Resubmit New Booking| S
```

### Mongoose Schemas
1. **`User`**: `name`, `email` (unique, lowercase), `passwordHash`, `department`, `role` (`ORGANIZER | HOD | PRINCIPAL | VENUE_INCHARGE | ADMIN`).
2. **`Venue`**: `name`, `location`, `capacity` (`>= 1`), `facilities[]`, `operatingHours` (`{ open, close }` `"HH:MM"`), `inchargeId` (`User`), `isActive`, `bookingLockSeq` (number, default `0`).
3. **`Booking`**: `eventName`, `eventType`, `description`, `organizerId` (`User`), `department`, `venueId` (`Venue`), `startDateTime` (UTC `Date`), `endDateTime` (UTC `Date`), `expectedParticipants`, `facilitiesRequired[]`, `specialRequirements`, `status`, `previousBookingId` (`Booking`), `rescheduleCount` (default `0`). Indexed on `{ venueId: 1, status: 1, startDateTime: 1, endDateTime: 1 }`.
4. **`Approval`**: `bookingId`, `approverId`, `role`, `decision` (`APPROVED | REJECTED | RESCHEDULED`), `comments`, `createdAt` (immutable, `updatedAt: false`).
5. **`Notification`**: `userId`, `message`, `isRead`, `bookingId`, `createdAt`. Indexed on `{ userId: 1, createdAt: -1 }`.

---

## 5. Complete REST API Reference (`/api`)

| Method | Path | Auth | Allowed Role(s) | Purpose |
|---|---|---|---|---|
| `GET` | `/api/health` | No | Public | Health check |
| `POST` | `/api/auth/login` | No | Public | Login with email + password; returns JWT & user |
| `GET` | `/api/auth/me` | Yes | Any | Current authenticated user |
| `GET` | `/api/venues` | Yes | Any | List all venues |
| `GET` | `/api/venues/:id` | Yes | Any | Single venue details |
| `GET` | `/api/venues/:id/availability?date=YYYY-MM-DD` | Yes | Any | Blocking bookings intersecting the IST date |
| `POST` | `/api/venues` | Yes | `ADMIN` | Create venue |
| `PATCH` | `/api/venues/:id` | Yes | `ADMIN` | Update venue, status, or `inchargeId` |
| `POST` | `/api/bookings` | Yes | `ORGANIZER` | Validate & atomically create booking |
| `GET` | `/api/bookings/mine` | Yes | `ORGANIZER` | Organizer's own bookings |
| `GET` | `/api/bookings/calendar` | Yes | Any | Calendar events (`start`, `end`, `venueId`, `department`) |
| `GET` | `/api/bookings/:id` | Yes | Scoped | Booking + full `approvalHistory` |
| `POST` | `/api/bookings/:id/approve` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Advance current stage |
| `POST` | `/api/bookings/:id/reject` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Reject with `>= 5` char reason |
| `POST` | `/api/bookings/:id/cancel` | Yes | `ORGANIZER` (owner) | Cancel pending booking & release slot |
| `POST` | `/api/bookings/:id/reschedule` | Yes | `ORGANIZER` (owner) | Atomically reschedule & reset to `PENDING_HOD` |
| `GET` | `/api/approvals/pending` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Role/scope-filtered pending requests |
| `GET` | `/api/approvals/history` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Past decisions by current approver |
| `GET` | `/api/notifications` | Yes | Any | Up to 50 latest notifications |
| `PATCH` | `/api/notifications/read-all` | Yes | Any | Mark all user notifications read |
| `PATCH` | `/api/notifications/:id/read` | Yes | Any | Mark single notification read |
| `GET` | `/api/admin/users` | Yes | `ADMIN` | List all users |
| `POST` | `/api/admin/users` | Yes | `ADMIN` | Create user |
| `GET` | `/api/admin/stats` | Yes | `ADMIN` | Dashboard KPIs & department counts |
| `GET` | `/api/admin/reports` | Yes | `ADMIN` | Venue utilization %, 6-month trend, dept breakdown |

---

## 6. How Key Parts Work & Design Rationale

1. **Race-Safe Booking Transactions (`Venue.bookingLockSeq` + `session.withTransaction`)**:
   - Under MongoDB WiredTiger snapshot isolation, two concurrent transactions reading zero overlapping bookings and inserting new documents with distinct `_id`s do not conflict by themselves.
   - Incrementing `bookingLockSeq` on the target `Venue` inside `session.withTransaction()` forces a document write lock per venue: the second concurrent request hits `WriteConflict`, automatically retries with a fresh snapshot, sees the first booking, and aborts with HTTP `409`.
2. **Real Time-Range Overlap & Adjacent Slots**:
   - Overlap uses `existing.startDateTime < newEnd && existing.endDateTime > newStart` against `BLOCKING_STATUSES` (`PENDING_*`, `CONFIRMED`). Adjacent bookings (`10:00–12:00` and `12:00–14:00`) do not overlap, while `REJECTED` and `CANCELLED` bookings immediately release slots.
3. **UTC Storage + `Asia/Kolkata` (`+05:30`) Enforcement**:
   - Dates are stored as UTC `Date`s in MongoDB for timezone-independent range queries, while operating-hours checks (`getISTDate(start) === getISTDate(end)` and `open <= startTime`, `endTime <= close`) and UI displays explicitly use `Asia/Kolkata`.
4. **Server-Side Stage & Scope Enforcement**:
   - `STAGE_ROLE_MAP` and `NEXT_STATUS_MAP` in `approval.service.ts` ensure a stage can only be acted on when `booking.status` matches, HODs are scoped to `booking.department`, Venue In-charges are scoped to `venue.inchargeId`, and `ADMIN` is blocked both by `requireRole` middleware and service-level checks.
5. **Resubmission vs. Rescheduling**:
   - **Rejected** bookings remain immutable; organizers click **Resubmit Revised Request** to create a fresh booking linked via `previousBookingId`.
   - **Pending or Confirmed** bookings can be **Rescheduled** (`POST /api/bookings/:id/reschedule`), atomically releasing the old slot, validating the new slot, resetting status to `PENDING_HOD`, and appending a `RESCHEDULED` entry to `Approval` so no audit history is ever lost.
6. **Zero-Dependency In-Browser QR & PDF Generation**:
   - `qrSvg.ts` implements Version 1–6 Byte-mode QR encoding with `GF(256)` Reed-Solomon ECC and 8-mask scoring in pure TypeScript for the `/panel/:venueId` Door Panel.
   - `pdfGenerator.ts` builds a standards-compliant PDF 1.4 binary stream with dynamic `xref` byte offsets for instant `CONFIRMED` booking passes.
7. **Zero-Config Dev Database Fallback**:
   - `connectDB()` in `server/src/config/db.ts` connects to `MONGO_URI` (`127.0.0.1:27017` with `replicaSet=rs0&directConnection=true`). In `development`, if MongoDB isn't reachable, it automatically boots `MongoMemoryReplSet` and runs `seedDatabase({ clear: false })`.

---

## 7. Seeded Test Accounts & Venues

All seeded accounts use password **`Password123!`**:

| Role | Email | Department | Notes |
|---|---|---|---|
| `ADMIN` | `admin@college.edu` | — | Manages users, venues & reports |
| `ORGANIZER` | `organizer.cs@college.edu` | Computer Science | Submits CS bookings |
| `ORGANIZER` | `organizer.ec@college.edu` | Electronics | Submits EC bookings |
| `HOD` | `hod.cs@college.edu` | Computer Science | Stage 1 for CS |
| `HOD` | `hod.ec@college.edu` | Electronics | Stage 1 for EC |
| `PRINCIPAL` | `principal@college.edu` | — | Stage 2 (all departments) |
| `VENUE_INCHARGE` | `incharge.aud@college.edu` | — | Main Auditorium (`1000` seats) |
| `VENUE_INCHARGE` | `incharge.halls@college.edu` | — | Seminar Hall 1 (`150`), Seminar Hall 2 (`100`), Conference Hall (`50`) |

---

## 8. Running & Testing Locally (Command Prompt)

```bat
:: 1. Install dependencies (if not already installed)
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\server
npm install
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\client
npm install

:: 2. Build & run server test suite (Vitest + Supertest + MongoMemoryReplSet)
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\server
npm run build
npm test

:: 3. Build client
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\client
npm run build

:: 4. Start backend (Terminal 1) and frontend (Terminal 2)
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\server
npm run dev
```
```bat
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\client
npm run dev
```

Open **`http://localhost:5173/login`** in your browser.
