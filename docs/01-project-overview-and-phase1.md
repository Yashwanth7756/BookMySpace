# BookMySpace — Complete Project Overview & Phase 1 Guide

> **BookMySpace** is a full-stack MERN + TypeScript college event and venue booking application featuring real-time slot availability, race-safe conflict prevention, in-app notifications, and a strict 3-stage sequential approval workflow.

---

## 1. Problem Statement & Core Goal

In a college campus, event spaces (auditoriums, seminar halls, conference rooms) are shared across multiple departments. Manual booking via paper forms or emails leads to:
- **Double bookings** when two organizers request the same hall concurrently.
- **Skipped approvals** when requests bypass department heads or venue caretakers.
- **No audit trail** of who approved or rejected a request and why.

**BookMySpace** solves this by enforcing:
1. Live visibility into **Available**, **Pending Approval**, and **Booked (Confirmed)** time slots in `Asia/Kolkata` (IST).
2. A **strictly sequential 3-stage approval pipeline** enforced on the backend server.
3. **Immutable approval history** and **mandatory rejection reasons** with one-click resubmission.
4. **Race-safe concurrent booking protection** using MongoDB transactions and per-venue document locking.

---

## 2. User Roles & Permissions

Every authenticated user has one of five server-enforced roles:

| Role | Scope & Responsibilities | What They Cannot Do |
|---|---|---|
| **ORGANIZER** | Browse venues & availability, submit booking requests, view their own bookings & timelines, cancel pending bookings, resubmit rejected bookings | Cannot view other organizers' bookings, cannot approve/reject, cannot edit venues or users |
| **HOD** | Stage 1 approver. Views & acts (`approve`/`reject`) **only** on `PENDING_HOD` requests from their **own department**; views their approval history | Cannot act on other departments, cannot act on `PENDING_PRINCIPAL` or `PENDING_INCHARGE` |
| **PRINCIPAL** | Stage 2 approver. Views & acts on `PENDING_PRINCIPAL` requests across **all departments**; views their approval history | Cannot act on `PENDING_HOD` (before HOD) or `PENDING_INCHARGE` |
| **VENUE_INCHARGE** | Stage 3 (final) approver. Views & acts **only** on `PENDING_INCHARGE` requests for **venues assigned to them**; views their approval history | Cannot act on venues assigned to other in-charges, cannot skip earlier stages |
| **ADMIN** | Creates/updates venues, assigns `VENUE_INCHARGE` to venues, toggles venue active status, creates/lists users, views campus booking stats | **Strictly blocked** from approving, rejecting, or skipping any approval stage |

---

## 3. Phase 1 Scope vs. Phase 2 Roadmap

### Implemented in Phase 1
- JWT authentication (`POST /api/auth/login`, `GET /api/auth/me`) + role-based route protection.
- Venue management (`GET`, `POST`, `PATCH /api/venues`) and daily IST slot availability (`GET /api/venues/:id/availability?date=YYYY-MM-DD`).
- Booking creation with Zod validation, IST operating-hours bounds, participant capacity check, real time-range overlap detection, and race-safe MongoDB transaction locking.
- Strictly sequential 3-stage approval workflow (`PENDING_HOD` → `PENDING_PRINCIPAL` → `PENDING_INCHARGE` → `CONFIRMED`), rejection with mandatory reason (`>= 5` chars), cancellation (`CANCELLED`), and resubmission (`previousBookingId`).
- Immutable `Approval` audit log (`never deleted`) and `Notification` creation on every status transition.
- Role-specific dashboards for Organizer, HOD, Principal, Venue In-charge, and Admin, plus Login, Venue List/Detail, Create Booking (slot picker), My Bookings, Booking Detail (status timeline), Users, and Notifications pages.
- Automated Vitest + Supertest integration & concurrency test suite using `MongoMemoryReplSet`.

### Planned for Phase 2
- Interactive **FullCalendar** month/week/day schedule view.
- Direct **rescheduling** workflow for confirmed/pending events.
- **Venue utilization** analytics and monthly/department reports.
- **PDF booking confirmation** download/export.

---

## 4. Sequential Approval Workflow

```mermaid
flowchart LR
    S["Organizer Submits"] --> HOD["PENDING_HOD (Own Dept HOD)"]
    HOD -->|Approve| PRIN["PENDING_PRINCIPAL"]
    HOD -->|Reject + Reason| REJ["REJECTED"]
    PRIN -->|Approve| INC["PENDING_INCHARGE (Assigned Venue In-charge)"]
    PRIN -->|Reject + Reason| REJ
    INC -->|Approve| CONF["CONFIRMED"]
    INC -->|Reject + Reason| REJ
    HOD -->|Organizer Cancel| CAN["CANCELLED"]
    PRIN -->|Organizer Cancel| CAN
    INC -->|Organizer Cancel| CAN
    REJ -->|Organizer Resubmits New Booking| S
```

### Slot-Blocking Rules
- **Blocking statuses** (`BLOCKING_STATUSES`): `PENDING_HOD`, `PENDING_PRINCIPAL`, `PENDING_INCHARGE`, `CONFIRMED`.
- **Non-blocking statuses**: `REJECTED` and `CANCELLED` immediately release the time slot so another event can book it.
- **Overlap formula**: `existing.startDateTime < newEnd AND existing.endDateTime > newStart` on the same `venueId`.
- **Adjacent slots**: Because strict `<` and `>` are used, `10:00–12:00` and `12:00–14:00` do **not** overlap and are both allowed.

---

## 5. Data Models (MongoDB + Mongoose)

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

1. **User**: `name`, `email` (unique, lowercase), `passwordHash`, `department`, `role` (`ORGANIZER | HOD | PRINCIPAL | VENUE_INCHARGE | ADMIN`), `timestamps`.
2. **Venue**: `name`, `location`, `capacity` (`>= 1`), `facilities[]`, `operatingHours` (`{ open: "HH:MM", close: "HH:MM" }`), `inchargeId` (`User` ref), `isActive`, `bookingLockSeq` (atomic transaction lock counter), `timestamps`.
3. **Booking**: `eventName`, `eventType`, `description`, `organizerId` (`User` ref), `department`, `venueId` (`Venue` ref), `startDateTime` (UTC `Date`), `endDateTime` (UTC `Date`), `expectedParticipants`, `facilitiesRequired[]`, `specialRequirements`, `status`, `previousBookingId` (optional `Booking` ref), `timestamps`. Compound index: `{ venueId: 1, status: 1, startDateTime: 1, endDateTime: 1 }`.
4. **Approval**: `bookingId` (`Booking` ref), `approverId` (`User` ref), `role`, `decision` (`APPROVED | REJECTED`), `comments`, `createdAt` (`updatedAt: false` — append-only history).
5. **Notification**: `userId` (`User` ref), `message`, `isRead`, `bookingId` (`Booking` ref), `createdAt`. Index: `{ userId: 1, createdAt: -1 }`.

---

## 6. REST API Reference (`/api`)

| Method | Endpoint | Auth | Allowed Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/health` | No | Public | Health check (`{ status: 'ok', time }`) |
| `POST` | `/api/auth/login` | No | Public | Verify email/password, return JWT + user |
| `GET` | `/api/auth/me` | Yes | Any | Return authenticated user profile |
| `GET` | `/api/venues` | Yes | Any | List all venues with populated in-charge |
| `GET` | `/api/venues/:id` | Yes | Any | Get single venue details |
| `GET` | `/api/venues/:id/availability?date=YYYY-MM-DD` | Yes | Any | Return blocking bookings for that IST date |
| `POST` | `/api/venues` | Yes | `ADMIN` | Create a venue (validates `inchargeId` role) |
| `PATCH` | `/api/venues/:id` | Yes | `ADMIN` | Update venue details, status, or in-charge |
| `POST` | `/api/bookings` | Yes | `ORGANIZER` | Validate + atomically check overlap & submit |
| `GET` | `/api/bookings/mine` | Yes | `ORGANIZER` | List organizer's own bookings |
| `GET` | `/api/bookings/:id` | Yes | Scoped | Get booking + ordered `approvalHistory` |
| `POST` | `/api/bookings/:id/approve` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Advance booking to next stage |
| `POST` | `/api/bookings/:id/reject` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Reject booking (requires `>= 5` char reason) |
| `POST` | `/api/bookings/:id/cancel` | Yes | `ORGANIZER` (owner) | Cancel pending booking & release slot |
| `GET` | `/api/approvals/pending` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Role/scope-filtered pending queue |
| `GET` | `/api/approvals/history` | Yes | `HOD`, `PRINCIPAL`, `VENUE_INCHARGE` | Past decisions made by the current approver |
| `GET` | `/api/notifications` | Yes | Any | Latest 50 notifications for current user |
| `PATCH` | `/api/notifications/:id/read` | Yes | Any | Mark a notification as read |
| `GET` | `/api/admin/users` | Yes | `ADMIN` | List all users (without `passwordHash`) |
| `POST` | `/api/admin/users` | Yes | `ADMIN` | Create user with hashed password |
| `GET` | `/api/admin/stats` | Yes | `ADMIN` | User/venue/booking counts + dept aggregation |

---

## 7. Frontend Pages & User Experience

- **Login (`/login`)**: Email/password sign-in + quick demo buttons for all 5 roles.
- **Role Dashboard (`/dashboard`)**: Automatically renders `OrganizerDashboard` (stats + recent bookings), `ApproverDashboard` (HOD / Principal / In-charge pending queue + history), or `AdminDashboard` (system counts, department breakdown, venue in-charge assignment).
- **Venues (`/venues`, `/venues/:id`)**: Searchable venue cards (with Admin create/edit modal) and daily IST availability grid showing Available (green), Pending (amber), and Booked (red) slots.
- **Book a Venue (`/bookings/new`)**: Form + live interactive `AvailabilityGrid` slot picker; also supports `?venueId=...&date=...&start=...&end=...` and `?resubmit=<rejectedBookingId>` pre-filling.
- **My Bookings (`/bookings/mine`)**: Status filter tabs (`ALL`, `PENDING_*`, `CONFIRMED`, `REJECTED`, `CANCELLED`) + inline cancel action.
- **Booking Detail (`/bookings/:id`)**: Full metadata, rejection banner showing who rejected and why, **Resubmit Revised Request** button when rejected, and vertical 4-step `StatusTimeline`.
- **Pending Approvals (`/approvals`)**: Approver queue with Approve (optional comment) and Reject (required reason `>= 5` chars) modals, plus **My History** tab.
- **Admin Users (`/admin/users`) & Stats (`/admin/stats`)**: User directory + user creation modal, venue activation & in-charge assignment.
- **Notifications (`/notifications` + Navbar Bell)**: Unread badge counter, 30s polling, click-to-read + deep-link to booking detail.

---

## 8. Seeded Test Accounts & Venues

All seeded accounts share the password **`Password123!`**:

| Role | Email | Department | Manages / Scope |
|---|---|---|---|
| `ADMIN` | `admin@college.edu` | — | All users & venues |
| `ORGANIZER` | `organizer.cs@college.edu` | Computer Science | CS events |
| `ORGANIZER` | `organizer.ec@college.edu` | Electronics | EC events |
| `HOD` | `hod.cs@college.edu` | Computer Science | Stage 1 for CS |
| `HOD` | `hod.ec@college.edu` | Electronics | Stage 1 for EC |
| `PRINCIPAL` | `principal@college.edu` | — | Stage 2 for all depts |
| `VENUE_INCHARGE` | `incharge.aud@college.edu` | — | Main Auditorium (1000 seats) |
| `VENUE_INCHARGE` | `incharge.halls@college.edu` | — | Seminar Hall 1 (150), Seminar Hall 2 (100), Conference Hall (50) |

---

## 9. Running Locally (Windows Command Prompt)

> Tip: To save either documentation file as a PDF, open it in VS Code / Markdown Preview or Chrome and use **Print → Save as PDF**.

```bat
:: Server build & tests
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\server
npm install
npm run build
npm test

:: Start server (uses local MongoDB rs0 if running, or auto-starts seeded MongoMemoryReplSet in dev)
npm run dev

:: Client build & dev server (in a second Command Prompt)
cd /d C:\Users\syash\.gemini\antigravity\scratch\BookMySpace\client
npm install
npm run build
npm run dev
```
