# BookMySpace — Tech Stack, Code Walkthrough & Architectural Rationale

This document explains **every technology in the stack**, **every file in `/server` and `/client`**, and **why the codebase was designed this way**.

---

## 1. Technology Stack & Why Each Tool Was Chosen

### Backend (`/server`)
| Technology | Version | Role | Why Chosen |
|---|---|---|---|
| **Node.js + Express** | `^4.19.2` | HTTP REST API | Lightweight, mature middleware pipeline (`authenticate` → `requireRole` → controller), clean separation of routes/controllers/services |
| **TypeScript** | `^5.4.5` | Type safety (`strict: true`) | Catches payload/model mismatches at compile time and keeps request/model shapes explicit |
| **MongoDB + Mongoose** | `^8.4.0` | Primary database & ODM | Schema validation, `populate()` for relational joins (`venueId`, `organizerId`, `approverId`), compound indexes, and multi-document ACID transactions (`startSession` / `withTransaction`) |
| **Zod** | `^3.23.8` | Request & env validation | Validates HTTP bodies and `process.env` at runtime with typed inference (`z.infer<...>`) and clear field-level error output (`error.flatten()`) — pinned to v3 for stable API compatibility |
| **jsonwebtoken + bcryptjs** | `^9.0.2` / `^2.4.3` | Stateless auth & password hashing | Standard `Bearer <token>` JWT auth with `bcryptjs` (pure JS, no native C++ build issues on Windows) |
| **Vitest + Supertest + mongodb-memory-server** | `^1.6.0` / `^7.0.0` / `^10.0.0` | Automated testing | Fast TS test runner, real HTTP middleware assertions via Supertest, and a real in-memory replica set (`MongoMemoryReplSet`) so transactions are genuinely tested without needing external DB setup |

### Frontend (`/client`)
| Technology | Version | Role | Why Chosen |
|---|---|---|---|
| **React 18 + TypeScript** | `^18.3.1` | Component UI | Predictable state & hooks (`AuthContext`, `NotificationContext`) with strict typing mirroring server models |
| **Vite** | `^5.4.11` | Dev server & bundler | Sub-second HMR and `/api` dev proxy (`http://localhost:5000`) eliminating CORS friction during local dev; pinned to v5 for `@vitejs/plugin-react@^4.3.0` peer compatibility |
| **Tailwind CSS** | `^3.4.4` | Utility styling | Rapid dark-theme UI with custom `brand` palette and reusable `.card` / `.btn-*` / `.input` component classes |
| **React Router DOM** | `^6.28.0` | Client-side routing | Declarative `ProtectedRoute` guards and `Outlet`-based `AppLayout` shell |
| **Axios + react-hot-toast** | `^1.7.2` / `^2.4.1` | API client & feedback | Request interceptor injects JWT automatically; response interceptor centralizes `401` expiry handling |

---

## 2. Project Folder Structure

```text
BookMySpace/
├── .env.example                        # Template for server environment variables
├── docker-compose.yml                  # MongoDB 7 single-node replica set (rs0) + auto rs.initiate
├── README.md                           # Setup instructions, seed logins, API summary
├── docs/
│   ├── 01-project-overview-and-phase1.md
│   └── 02-tech-stack-architecture-and-code-walkthrough.md
├── server/
│   ├── package.json                    # Scripts: dev, build, start, seed, test
│   ├── tsconfig.json                   # Strict CommonJS TS compilation to dist/
│   ├── vitest.config.ts                # Node test environment, 30s test / 60s hook timeout
│   └── src/
│       ├── index.ts                    # Express app setup, CORS, /health & /api/health, route mounting
│       ├── config/
│       │   ├── env.ts                  # Zod-validated env config (with test defaults)
│       │   └── db.ts                   # Mongoose connection + dev MongoMemoryReplSet auto-fallback
│       ├── models/
│       │   ├── User.ts                 # User schema & roles
│       │   ├── Venue.ts                # Venue schema + bookingLockSeq lock field
│       │   ├── Booking.ts              # Booking schema, BLOCKING_STATUSES, overlap index
│       │   ├── Approval.ts             # Append-only Approval audit schema
│       │   └── Notification.ts         # In-app Notification schema + user/date index
│       ├── middleware/
│       │   ├── auth.ts                 # JWT verification -> attaches req.user
│       │   └── requireRole.ts          # Role-based access guard factory
│       ├── validators/
│       │   ├── auth.validators.ts      # loginSchema
│       │   ├── venue.validators.ts     # createVenueSchema, updateVenueSchema
│       │   ├── booking.validators.ts   # createBookingSchema, approvalSchema, rejectionSchema
│       │   └── admin.validators.ts     # createUserSchema
│       ├── services/
│       │   ├── auth.service.ts         # Credential check & JWT signing
│       │   ├── venue.service.ts        # Venue CRUD + IST day availability query
│       │   ├── booking.service.ts      # Validation, transaction lock, overlap check, cancel
│       │   ├── approval.service.ts     # Stage state machine, scoping, approval history, notifications
│       │   └── notification.service.ts # Transaction-aware notification helper
│       ├── controllers/                # Thin HTTP adapters (parse Zod -> call service -> map status)
│       │   ├── auth.controller.ts
│       │   ├── venue.controller.ts
│       │   ├── booking.controller.ts
│       │   ├── approval.controller.ts
│       │   ├── notification.controller.ts
│       │   └── admin.controller.ts
│       ├── routes/                     # Express routers binding middleware & controllers
│       │   ├── auth.routes.ts
│       │   ├── venue.routes.ts
│       │   ├── booking.routes.ts
│       │   ├── approval.routes.ts
│       │   ├── notification.routes.ts
│       │   └── admin.routes.ts
│       ├── seed/
│       │   ├── seedData.ts             # Reusable idempotent/clearable seedDatabase() helper
│       │   └── seed.ts                 # CLI seed script (npm run seed)
│       └── tests/
│           └── booking.test.ts         # Full unit + concurrency + Supertest API integration suite
└── client/
    ├── package.json                    # "type": "module", dev/build/preview scripts
    ├── tsconfig.json                   # Strict bundler TS config
    ├── vite.config.ts                  # Port 5173 + /api -> localhost:5000 proxy
    ├── tailwind.config.ts              # Inter font, brand indigo scale, animations
    ├── postcss.config.js               # Tailwind + Autoprefixer
    ├── index.html                      # Entry HTML + Google Fonts (Inter)
    ├── public/favicon.svg              # SVG app icon
    └── src/
        ├── main.tsx                    # React root + BrowserRouter + Toaster
        ├── index.css                   # Tailwind base + reusable .card/.btn-*/.input/.badge classes
        ├── App.tsx                     # Routes, ProtectedRoute, DashboardRouter
        ├── types/index.ts              # Shared TypeScript interfaces matching server models
        ├── api/
        │   ├── axios.ts                # Axios instance + JWT request/401 response interceptors
        │   ├── auth.api.ts             # login, me
        │   ├── venues.api.ts           # list, get, availability, create, update
        │   ├── bookings.api.ts         # create, mine, get, approve, reject, cancel, pending, approverHistory
        │   ├── notifications.api.ts    # list, markRead
        │   └── admin.api.ts            # users, createUser, stats
        ├── context/
        │   ├── AuthContext.tsx         # Auth state, localStorage persistence, login/logout
        │   └── NotificationContext.tsx # 30s notification polling, unreadCount, markRead
        ├── utils/
        │   ├── statusHelpers.ts        # Status labels, badge colors, STAGE_STEPS
        │   └── dateHelpers.ts          # Asia/Kolkata formatting & ISO offset helpers
        ├── components/
        │   ├── ui/                     # Spinner, PageLoader, StatusBadge, RoleBadge, Modal, EmptyState
        │   ├── layout/                 # Navbar, Sidebar, AppLayout (responsive mobile drawer)
        │   ├── booking/                # StatusTimeline
        │   └── venue/                  # AvailabilityGrid
        └── pages/
            ├── auth/LoginPage.tsx
            ├── organizer/              # OrganizerDashboard, MyBookingsPage, CreateBookingPage, BookingDetailPage
            ├── approver/ApproverDashboard.tsx
            ├── admin/                  # AdminDashboard, UsersPage
            ├── venue/                  # VenueListPage, VenueDetailPage
            └── notifications/NotificationsPage.tsx
```

---

## 3. File-by-File Breakdown

### Server Core & Configuration
- **`server/src/index.ts`**: Configures `cors` (`CLIENT_ORIGIN`) and `express.json()`, mounts `/health`, `/api/health`, and all 6 `/api/*` routers, adds a JSON 404 fallback, and exports `{ app }` for Supertest. `start()` is guarded by `if (env.NODE_ENV !== 'test')` so importing `app` in Vitest doesn't open a real network port or connect to the dev DB.
- **`server/src/config/env.ts`**: Loads `.env` via `dotenv`, validates `PORT`, `MONGO_URI`, `JWT_SECRET` (min 32 chars), `JWT_EXPIRES_IN`, `NODE_ENV`, and `CLIENT_ORIGIN` (falling back to `CLIENT_URL`) using Zod. In `test` mode, provides safe test defaults for `MONGO_URI` and `JWT_SECRET` so Vitest runs without requiring a `.env` file.
- **`server/src/config/db.ts`**: Connects Mongoose to `env.MONGO_URI` with a 3s timeout. In `development` mode, if local MongoDB is unreachable, `connectDB()` automatically boots an in-memory `MongoMemoryReplSet` and calls `seedDatabase({ clear: false })` so the app stays immediately runnable and transaction-capable without manual DB installation.

### Server Models, Middleware & Validators
- **`server/src/models/User.ts`**: Defines `UserRole` union (`ORGANIZER`, `HOD`, `PRINCIPAL`, `VENUE_INCHARGE`, `ADMIN`) and unique lowercase `email`.
- **`server/src/models/Venue.ts`**: Stores capacity, facilities, `{ open, close }` operating hours, `inchargeId` ref, `isActive`, and `bookingLockSeq` (used to serialize concurrent booking transactions per venue).
- **`server/src/models/Booking.ts`**: Defines `BOOKING_STATUS` and `BLOCKING_STATUSES` (`PENDING_HOD`, `PENDING_PRINCIPAL`, `PENDING_INCHARGE`, `CONFIRMED`), UTC `Date` start/end fields, `previousBookingId` self-reference for resubmissions, and a compound index `{ venueId: 1, status: 1, startDateTime: 1, endDateTime: 1 }` to accelerate overlap queries.
- **`server/src/models/Approval.ts`**: Append-only decision log (`createdAt` only, `updatedAt: false`) storing `bookingId`, `approverId`, `role`, `decision`, and `comments`. No delete endpoints exist.
- **`server/src/models/Notification.ts`**: Stores per-user notifications linked to `bookingId`, indexed by `{ userId: 1, createdAt: -1 }`.
- **`server/src/middleware/auth.ts`**: Extracts `Bearer <token>`, verifies JWT signature, loads `User` (omitting `passwordHash`), and attaches `req.user`. Rejects missing/invalid/stale tokens with `401`.
- **`server/src/middleware/requireRole.ts`**: Higher-order middleware `requireRole(...roles)` returning `403` whenever `req.user.role` is not in the allowed list.
- **`server/src/validators/*.ts`**:
  - `auth.validators.ts`: Validates email format & password length (`>= 6`).
  - `venue.validators.ts`: Validates `HH:MM` regex (`^([0-1]\d|2[0-3]):[0-5]\d$`), positive capacity, `inchargeId`, and partial updates.
  - `booking.validators.ts`: Validates ISO datetime strings with timezone offset (`z.string().datetime({ offset: true })`), enforces `endDateTime > startDateTime` via `.refine()`, optional `previousBookingId`, and requires rejection comments `>= 5` chars (`rejectionSchema`).
  - `admin.validators.ts`: Validates new user creation (`password >= 8` chars, valid role enum).

### Server Services, Controllers & Routes
- **`server/src/services/auth.service.ts` & `auth.controller.ts` & `auth.routes.ts`**: Authenticates via `bcryptjs.compare` and signs JWT (`{ userId }`). `/me` returns `req.user`.
- **`server/src/services/venue.service.ts` & `venue.controller.ts` & `venue.routes.ts`**: `createVenue` and `updateVenue` verify `inchargeId` actually belongs to a `VENUE_INCHARGE` user. `getVenueAvailability(venueId, date)` translates a `YYYY-MM-DD` IST day (`00:00:00+05:30` to `23:59:59+05:30`) into UTC bounds and returns all `BLOCKING_STATUSES` bookings intersecting that day.
- **`server/src/services/booking.service.ts` & `booking.controller.ts` & `booking.routes.ts`**:
  - `createBooking`: Checks venue exists & `isActive`, validates `previousBookingId` ownership & `REJECTED` status if resubmitting, checks `expectedParticipants <= venue.capacity`, checks same-day IST bounds and operating hours, then runs the race-safe transaction (`Venue.findOneAndUpdate` lock + `Booking.findOne` overlap query + `Booking.create` + HOD notifications).
  - `getBookingByIdHandler`: Enforces scoped read access (`ORGANIZER` owns it, `HOD` matches department, `VENUE_INCHARGE` manages the venue, `PRINCIPAL`/`ADMIN` see all) and returns `{ booking, approvalHistory }`.
  - `cancelBooking`: Ensures only the owning `ORGANIZER` can cancel a pending booking (`PENDING_*`), moves status to `CANCELLED`, and logs a notification.
- **`server/src/services/approval.service.ts` & `approval.controller.ts` & `approval.routes.ts`**:
  - `getPendingForUser`: Scopes `HOD` by `department`, `VENUE_INCHARGE` by `Venue.find({ inchargeId })`, and `PRINCIPAL` to all `PENDING_PRINCIPAL`.
  - `approveBooking` / `rejectBooking`: Explicitly blocks `ADMIN`, checks `STAGE_ROLE_MAP[booking.status] === role`, verifies HOD department match and In-charge venue ownership, transitions status via `NEXT_STATUS_MAP` (or sets `REJECTED`), inserts an `Approval` document, and creates notifications for both the next stage approver and the organizer.
  - `getApprovalHistoryForUser`: Powers the **My History** tab on approver dashboards.
- **`server/src/controllers/admin.controller.ts` & `admin.routes.ts`**: Locked behind `authenticate` + `requireRole('ADMIN')`. Handles user listing, user creation (`bcryptjs.hash(password, 12)`), and aggregate dashboard counts (`byDepartment`).
- **`server/src/controllers/notification.controller.ts` & `notification.routes.ts`**: Returns up to 50 latest notifications for `req.user._id` and marks individual notifications read scoped to `{ _id, userId }`.

### Client Core & UI
- **`client/src/api/axios.ts`**: Injects `Authorization: Bearer <token>` from `localStorage`. On `401`, clears session and redirects to `/login` **only when** the failing request is not `/auth/login` and the user isn't already on `/login`.
- **`client/src/context/AuthContext.tsx` & `NotificationContext.tsx`**: Manage session persistence (`bms_token`, `bms_user`) and poll `/api/notifications` every 30s while logged in.
- **`client/src/utils/dateHelpers.ts` & `statusHelpers.ts`**: Always format dates in `timeZone: 'Asia/Kolkata'`, convert `<input type="date|time">` values to explicit `+05:30` ISO strings (`fromLocalToISO` / `${date}T${time}:00+05:30`), and centralize badge styles & timeline steps.
- **`client/src/components/venue/AvailabilityGrid.tsx`**: Computes hourly slots between `venue.operatingHours.open` and `close` in IST, evaluates overlap against `bookings`, renders green (`Available`), amber (`Pending Approval`), or red (`Booked (Confirmed)`), and optionally invokes `onSelectSlot(start, end)` for 1-click booking slot selection.
- **`client/src/components/booking/StatusTimeline.tsx`**: Maps `PENDING_HOD` → `PENDING_PRINCIPAL` → `PENDING_INCHARGE` → `CONFIRMED` + `approvalHistory` into a visual step indicator displaying approver names, timestamps, and comments.
- **`client/src/components/layout/{Navbar,Sidebar,AppLayout}.tsx`**: Responsive layout with a mobile slide-over sidebar, notification bell dropdown, and role-filtered navigation items.
- **Pages**: `LoginPage`, `OrganizerDashboard`, `MyBookingsPage`, `CreateBookingPage`, `BookingDetailPage`, `ApproverDashboard`, `AdminDashboard`, `UsersPage`, `VenueListPage`, `VenueDetailPage`, `NotificationsPage`.

---

## 4. Why We Built Key Parts This Way ("Why Like That Only?")

### 1. Why MongoDB Replica Set + `Venue.bookingLockSeq` inside `session.withTransaction()`?
- **Why not just query `Booking.findOne(...)` and then `Booking.create(...)`?**
  If two organizers click "Submit" at the exact same millisecond for `10:00–12:00`, both queries run before either insert commits, so both see "no conflict" and both bookings succeed.
- **Why wasn't `session.withTransaction()` *alone* enough?**
  During our actual Phase 1 Vitest concurrency test (`Concurrency: race-safe booking`), two simultaneous `createBooking()` calls **both succeeded** inside `withTransaction()`! Why? Because MongoDB WiredTiger uses **Snapshot Isolation** by default: two concurrent transactions reading 0 documents and inserting two *new* documents with different `_id`s have no write-write conflict on any shared document, so MongoDB allows both to commit (classic phantom/write-skew).
- **Why increment `Venue.bookingLockSeq` first inside the transaction?**
  By running `Venue.findOneAndUpdate({ _id, isActive: true }, { $inc: { bookingLockSeq: 1 } }, { session })` at the start of the transaction, both concurrent requests try to write to the **exact same `Venue` document**. WiredTiger detects the `WriteConflict` (`TransientTransactionError`), and the MongoDB driver's `withTransaction()` helper automatically retries the second transaction with a **fresh snapshot** after the first commits. On retry, `Booking.findOne(...)` sees the first booking and aborts cleanly with `"Venue is already booked..."`.
- **Why a per-venue lock instead of a unique slot index?**
  Because bookings use arbitrary continuous start/end timestamps (e.g., `10:15–11:45` vs `11:00–12:30`), not fixed slot IDs — a unique index cannot detect partial time-range overlaps.

### 2. Why Real Time-Range Overlap (`existingStart < newEnd AND existingEnd > newStart`)?
- Fixed 1-hour buckets fail when events use half-hours (`09:30–11:30`) or span arbitrary durations.
- Strict inequalities (`<` and `>`) ensure two events touching at a boundary (`10:00–12:00` and `12:00–14:00`) satisfy `12:00 > 12:00 === false`, so adjacent bookings are cleanly permitted without off-by-one hacks.

### 3. Why Store UTC `Date`s in MongoDB While Validating & Rendering in `Asia/Kolkata` (`+05:30`)?
- Storing native UTC `Date` objects in MongoDB ensures range comparisons (`$lt`, `$gt`) and sorting work reliably regardless of server/host OS timezone.
- Sending `+05:30` offsets from the client (`${date}T${time}:00+05:30`) and explicitly converting to IST (`+ 5.5h`) in `booking.service.ts` prevents a browser or cloud server running in UTC from misinterpreting `08:00–22:00` campus operating hours.
- Enforcing `getISTDate(start) === getISTDate(end)` prevents an overnight booking (e.g., Day 1 `10:00` to Day 2 `11:00`) from sneaking past a daily `08:00–22:00` operating-hours check.

### 4. Why Enforce Role & Stage Rules on the Server (Even Though the UI Already Hides Buttons)?
- Anyone can send raw `POST /api/bookings/:id/approve` requests with `curl` or Postman.
- Locking routes with `requireRole(...)` **and** validating `STAGE_ROLE_MAP[booking.status] === role`, `HOD` department matching, `VENUE_INCHARGE` venue ownership, and explicitly rejecting `ADMIN` inside `approval.service.ts` ensures an Admin or wrong-stage user can never approve or skip a stage even if UI checks are bypassed.

### 5. Why Append-Only `Approval` Records + `previousBookingId` Resubmission?
- Rewriting a rejected booking back to `PENDING_HOD` in place would blur old rejections with new reviews or risk losing audit context.
- Creating a fresh booking linked via `previousBookingId` gives the revised request a clean 3-stage pipeline while keeping the original rejected booking and its `Approval` history permanently intact for transparency.

### 6. Why Skip `/auth/login` in the Axios `401` Interceptor?
- Originally, any `401` response triggered `window.location.href = '/login'`. When a user entered a wrong password on `/login`, the `401` from `/api/auth/login` reloaded the entire page before `LoginPage` could display `"Invalid credentials"` via `react-hot-toast`. Guarding `!err.config?.url?.includes('/auth/login')` fixes that cleanly.

### 7. Why Thin Controllers + Services + Zod Schemas?
- **Zod validators** reject malformed payloads (`400`) before touching MongoDB.
- **Services** hold all business rules, transactions, and notifications, which also lets Vitest test `createBooking` / `approveBooking` directly alongside full HTTP Supertest tests.
- **Controllers** stay minimal: parse Zod → call service → map errors to HTTP status codes (`400`, `403`, `404`, `409`).

### 8. Why Dev-Only `MongoMemoryReplSet` Auto-Fallback in `db.ts`?
- Transactions require a replica set (`rs0`), which normally forces developers to run Docker or manually configure `mongod --replSet rs0`.
- Falling back to `MongoMemoryReplSet` + `seedDatabase({ clear: false })` **only** when `NODE_ENV === 'development'` and `MONGO_URI` is unreachable gives zero-config local startup while keeping production strict (fail-fast) and keeping persistent Docker/local MongoDB as the first choice whenever running.
