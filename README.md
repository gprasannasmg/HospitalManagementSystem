# Hospital Management System

Front-desk app to manage **departments, doctors, patients and appointments**.

**Stack:** React 18 + Vite (frontend) · Node.js + Express (backend) · PostgreSQL · JWT login · zod validation

## Setup

Requirements: Node 18+, PostgreSQL 14+ (or Docker).

```bash
# 1. Database (skip if you already have Postgres with a "hms" database)
docker compose up -d

# 2. Backend  -> http://localhost:4000
cd backend
cp .env.example .env          # edit DATABASE_URL if needed
npm install
npm run db:setup              # drops & recreates tables, then loads seed data
npm run dev

# 3. Frontend -> http://localhost:5173   (new terminal)
cd frontend
npm install
npm run dev
```

Login: **admin / admin123** (from `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env`).
The Vite dev server proxies `/api` to the backend, so no CORS setup is needed.

### Environment variables (`backend/.env.example`)
| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign login tokens |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | The single admin account |
| `CORS_ORIGIN` | Optional allowed origin |

> `npm run db:setup` **destroys existing data** in the `public` schema. Seed: 8 departments, 12 doctors, 15 patients, ~26 appointments (all fake).

## Database schema (`backend/db/schema.sql`)

```
departments 1───* doctors 1───* appointments *───1 patients
```

| Table | Key columns / constraints |
|---|---|
| **departments** | `id`, `name` (unique, case-insensitive index), `description` |
| **doctors** | `id`, `name`, `department_id` → departments (**RESTRICT**), `specialisation`, `phone`, `email` (**unique**), `consultation_fee` (≥ 0), `available_days TEXT[]` (CHECK: non-empty, Mon–Sun only), `status` (active/inactive) |
| **patients** | `id`, `patient_code` (unique, auto `PAT-0001` from a sequence), `name`, `gender`, `date_of_birth` (not in future), `phone`, `email`, `address`, `blood_group`, `emergency_contact`, `is_active` (soft delete), `created_at` |
| **appointments** | `id`, `patient_id` → patients (RESTRICT), `doctor_id` → doctors (RESTRICT), `appointment_date`, `time_slot` (`HH:MM`), `reason`, `status` (scheduled/completed/cancelled), `notes`, timestamps |

**Double-booking guard (database level):**
```sql
CREATE UNIQUE INDEX uq_doctor_slot_active
  ON appointments (doctor_id, appointment_date, time_slot) WHERE status <> 'cancelled';
```
Other indexes: `doctors(department_id, status)`, `patients(lower(name))`, `patients(phone)`, `appointments(appointment_date)`, `appointments(patient_id)`.

## API

All routes except `POST /api/auth/login` and `GET /api/health` require `Authorization: Bearer <token>`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | `{username, password}` → `{token}` |
| GET / POST | `/api/departments` | list: `search, sort, order, page, limit` |
| GET / PUT / DELETE | `/api/departments/:id` | delete blocked (409) if doctors exist |
| GET / POST | `/api/doctors` | list: `search, departmentId, status, sort, order, page` |
| GET / PUT / DELETE | `/api/doctors/:id` | delete = mark inactive; 409 if scheduled appointments |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | slot grid (booked / past) for a day |
| GET / POST | `/api/patients` | list: `search` (name/phone/code), `gender`, `bloodGroup`, `sort`, `order`, `page` |
| GET / PUT / DELETE | `/api/patients/:id` | soft delete; 409 if scheduled appointments |
| GET | `/api/patients/:id/appointments` | all appointments of the patient |
| GET / POST | `/api/appointments` | list: `date, doctorId, status, search, sort, order, page` |
| GET / PUT / DELETE | `/api/appointments/:id` | |
| PATCH | `/api/appointments/:id/status` | `{status: completed \| cancelled}` |
| GET | `/api/dashboard/summary` | totals, today's appointments, appointments per department |

Lists return `{ data: [...], meta: { page, limit, total, totalPages } }` (10 per page by default).
Errors always look like `{ "error": { "code", "message", "details": { field: message } } }`.
Status codes: 200, 201, 400 (validation / business rule), 401, 404, 409 (conflict), 500.

## Business rules
- A doctor cannot have two non-cancelled appointments in the same date + slot → **409** (checked by the DB unique index; the API maps it to a friendly message).
- Booking only on the doctor's available weekdays, never in the past (a slot that already started today counts as past), and only with an active doctor and active patient → **400**.
- Status can only move `scheduled → completed | cancelled`; anything else → **409**.
- Rescheduling is only allowed for scheduled appointments.

## Assumptions
- Fixed 30-minute slots from 09:00 to 16:30 (`backend/src/slots.js`). Server local time is used for "today" / "past".
- Cancelling an appointment frees its slot (the unique index ignores cancelled rows).
- Doctors are soft-deleted (status → inactive) so appointment history survives; patients are soft-deleted (`is_active = false`). Appointments and departments are hard-deleted (departments only when empty).
- "Emergency contact" is a phone number. Patient email is optional.
- Dropdowns in the booking form load up to 100 patients/doctors.
- Single admin user from env vars; token valid 8 hours.

## Bonus features included
- Time-slot grid in the booking form (doctor's daily availability).
- Printable appointment slip (browser print → "Save as PDF").

## What I would improve with more time
- Searchable patient picker (async autocomplete) instead of a 100-item dropdown.
- Automated tests (API integration tests with a test database) and migrations tool (e.g. node-pg-migrate).
- Billing for completed appointments, Swagger/OpenAPI docs, refresh tokens, per-doctor custom working hours.
