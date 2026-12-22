# ApexHack 2026 — Hackathon Registration & Management Platform

A full-stack university hackathon registration platform built with **React**, **TypeScript**, **Tailwind CSS**, **Express**, **Drizzle ORM**, **PostgreSQL (Cloud SQL)**, and **Firebase Google Authentication**.

## Architecture

- **Frontend (`src/`)**:
  - `/` (`src/pages/HomePage.tsx`): Event overview, schedule, deadlines, 8 engineering domains, participation instructions, and live non-PII entry counts.
  - `/register` (`src/pages/RegisterPage.tsx`): Multi-section form (Personal, Educational, Hackathon, and dynamic Team fields for 2–4 members) with live completion progress and Zod validation.
  - `/success` (`src/pages/SuccessPage.tsx`): Confirmation page displaying the generated `APX-2026-XXXXXX` registration ID, complete participant/team summary, print layout, and `.txt` ticket download.
  - `/admin` (`src/pages/AdminDashboard.tsx`): Protected organizer dashboard with Google Sign-In, real-time 15s auto-refresh, KPI cards, domain-wise breakdown bars, search/filters, detail drawer, status updates, delete confirmation modal, admin access management, and CSV/Excel exports.
- **Backend (`server.ts`)**:
  - `POST /api/registrations`: Validates payload, checks duplicate email atomically, inserts into `participants`, `teams`, `team_members`, and `registration_records` in a single PostgreSQL transaction.
  - `GET /api/public/stats`: Returns non-PII aggregate event counts only.
  - `GET /api/admin/me`, `/api/admin/registrations`, `PATCH /api/admin/registrations/:id`, `DELETE /api/admin/registrations/:id`, `GET /api/admin/export`, `/api/admin/users`: All protected by server-side Firebase ID token verification and active membership check in `admin_users`.
- **Database (`src/db/schema.ts` & `database/schema.sql`)**:
  - Five relational tables: `participants`, `teams`, `team_members`, `registration_records`, `admin_users`.
  - This environment runs **Cloud SQL for PostgreSQL** with **Drizzle ORM** instead of Supabase. `database/schema.sql` contains the equivalent PostgreSQL DDL if you wish to mirror the schema elsewhere.

## Environment Variables

Configure runtime variables in your environment (never commit real secrets):

- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` (runtime database access)
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` (schema push via `drizzle-kit`)
- `INITIAL_ADMIN_EMAIL` (optional fallback bootstrap email for the first organizer login)

## Admin Login Setup

1. Authorized administrators sign in with Google on `/admin`.
2. Their verified email must exist in `admin_users` with `is_active = TRUE`.
3. Once signed in, use the **Admins** button inside the dashboard to add or remove additional organizer emails.

## Installation & Execution

```bash
npm install
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
npm run dev
```

## Verification & Production Build

```bash
npx --yes tsx --test src/shared/hackathon.test.ts
npm run lint
npm run build
npm start
```
