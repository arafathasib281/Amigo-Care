# Amigo — Hospital & Elderly Care Management System

The website that pairs with the Amigo line-following medicine delivery robot.
Nurses/admin manage patients, beds, RFID tags, and medicine schedules and
dispatch Amigo with one tap. Patients log in to see their own schedule and
delivery updates. A webhook endpoint (`/api/robot/scan`) is where the real
robot hardware reports in when its RFID reader detects a bed tag.

## Tech stack

- **Next.js 14** (App Router, TypeScript)
- **`node:sqlite`** — Node's own built-in SQLite database (no npm package, no native
  compilation, no Visual Studio / build tools needed). Data lives in `data/amigo.db`.
- **Tailwind CSS** for styling
- **jose** for signed session cookies, **bcryptjs** for password hashing

No Docker, no cloud database, no API keys, and nothing to compile — everything
runs locally with just `npm install`.

> Requires **Node.js 22.5 or newer** (built-in SQLite support). Check yours with
> `node -v`. If you're on an older version, download the current LTS from
> https://nodejs.org.
> You'll see a one-line `ExperimentalWarning: SQLite is an experimental
> feature` in the terminal — that's expected and harmless, not an error.

## 1. Install Node.js

Download the LTS version from https://nodejs.org if you don't have it.
Check it worked:
```
node -v
npm -v
```

## 2. Open the project in VS Code

Unzip the project, then in VS Code: **File → Open Folder** → select the
`amigo-web` folder. Open a terminal: **Terminal → New Terminal**.

## 3. Install dependencies

```
npm install
```

## 4. Seed the database

```
npm run seed
```

Creates `data/amigo.db` with demo staff, patients, beds/RFID tags, medicines
and schedules. Safe to re-run any time — it resets the data back to this
starting point.

## 5. Start the app

```
npm run dev
```

Open http://localhost:3000

## Demo logins

| Role    | ID / Email          | Password    |
|---------|----------------------|-------------|
| Staff   | staff@amigo.care     | amigo123    |
| Staff   | admin@amigo.care     | amigo123    |
| Patient | P-1001 (Abdul Karim) | patient123  |
| Patient | P-1002 (Rehana Begum)| patient123  |

## How the robot workflow is modeled

1. **Staff dispatches** a scheduled dose from `/staff/dashboard` → `POST /api/deliveries`
   creates a `DISPATCHED` delivery and sets Amigo's status to `DELIVERING`.
2. **Amigo follows the line** to the bed (in hardware, the ESP32/Arduino module
   drives the motors along the IR line sensors — no website involvement here).
3. **RFID scan**: when Amigo's reader detects the bed's tag, it calls
   `POST /api/robot/scan` with `{ "tagUid": "..." }`. This is the exact
   endpoint your physical robot should call over Wi-Fi — point its HTTP client
   at this route once the hardware is ready. The dashboard's
   "Simulate RFID scan" button calls this same endpoint for demo purposes.
4. The delivery becomes `ARRIVED` and a staff notification fires instantly.
5. **Staff confirms the handoff** → `POST /api/deliveries/:id/deliver` marks
   it `DELIVERED`, notifies the patient, and sends Amigo back to `IDLE`.

## Project structure

```
src/
  app/
    page.tsx                 landing page
    login/page.tsx           staff + patient login
    staff/                   staff dashboard, patients, deliveries, notifications
    patient/                 patient schedule, history, profile
    api/                     all backend routes (see below)
  components/                shared UI (Button, Card, StatusPill, nav bars)
  lib/
    db.ts                    SQLite schema + connection
    auth.ts                  session cookie helpers
  middleware.ts               route protection by role
scripts/seed.ts               demo data
data/amigo.db                 the actual database file (created on first run/seed)
```

### API routes

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/session`
- `GET/POST /api/patients`, `GET/PATCH /api/patients/:id`
- `GET /api/beds`, `GET/POST /api/medicines`, `GET/POST /api/schedules`
- `GET/POST /api/deliveries`, `POST /api/deliveries/:id/deliver`
- `POST /api/robot/scan` — hardware webhook, `GET /api/robot/status`
- `GET /api/notifications`, `POST /api/notifications/:id/read`
- `POST /api/patient/change-password`

## Connecting the real robot later

Point the robot's Wi-Fi module at your server's `/api/robot/scan` with a
JSON body of `{ "tagUid": "<the UID it just read>" }`. Make sure the tag UID
values in the `beds` table (see `scripts/seed.ts` or the staff dashboard)
match the UIDs your RFID reader actually reports.

## Notes

- The database is a single file (`data/amigo.db`) — back it up by copying that file.
- Session secret: for anything beyond local demo use, set an
  `AMIGO_SESSION_SECRET` environment variable (32+ random characters) instead
  of the built-in default in `src/lib/auth.ts` / `src/middleware.ts`.
- To deploy, any Node.js host works (Render, Railway, a VPS, etc.) — since the
  database is a local SQLite file, avoid serverless/edge platforms that don't
  offer persistent disk (e.g. plain Vercel functions).
