# ClinicQ

A single-clinic queue system built with React, Vite, Express and MongoDB. Patients choose a doctor, reception records manual payments, and doctors see only their assigned queue. The public board shows ticket numbers without identities or urgency flags. Use synthetic data only.

[App](https://dreamweaver19-clinic-queue.onrender.com/) · [Waiting room](https://dreamweaver19-clinic-queue.onrender.com/display) · [Swagger UI](https://dreamweaver19-clinic-queue.onrender.com/docs) · [OpenAPI](https://dreamweaver19-clinic-queue.onrender.com/openapi.json)

## Try the live demo

[Open ClinicQ](https://dreamweaver19-clinic-queue.onrender.com/) and choose a role under **Try a demo**. No registration or password is needed. Use fictional details only. Demo visitors share a practice queue separate from regular clinic visits.

1. **Patient** — Book today with Dr Aditi Sharma and note the ticket number.
2. **Receptionist** — Find that ticket and record a simulated fee. You can also add a walk-in or prioritize an urgent visit.
3. **Doctor** — Start the paid consultation, open Queue Display to see the current ticket, then complete the visit.

Sign out between roles, or use separate browser profiles to watch live updates. If the shared patient already has an active ticket, continue with that ticket or add a walk-in at reception. Demo logins never grant owner access.

## Architecture

```mermaid
flowchart LR
    P[Patient] --> UI[React / Vite]
    D[Doctor] --> UI
    R[Reception] --> UI
    A[Owner] --> UI
    UI -->|HTTPS| API[Express on Render]
    API -->|Transactions and indexes| DB[(MongoDB Atlas)]
    API -->|SSE refresh signals| UI
    API -->|Tickets only| TV[Public display]
    API -. optional .-> Mail[Resend]
```

```mermaid
sequenceDiagram
    Patient->>API: Choose doctor and date
    API->>MongoDB: Increment daily counter inside transaction
    API->>MongoDB: Check schedule, existing visits and remaining capacity
    MongoDB-->>API: Commit ticket or abort
    API-->>Patient: Stable ticket and calculated position
    Reception->>API: Record manual payment once
    Doctor->>API: Claim assigned paid visit
    API-->>Display: Refresh anonymous ticket board
    Doctor->>API: Complete consultation
```

## Access model

| Actor | API surface | Controls |
|---|---|---|
| Public | /api/auth, /api/events, /api/appointments/queue/public | Patient signup and today's anonymized queue |
| Patient | /api/appointments | Own visits, doctor selection, receipts and unpaid cancellation |
| Reception | /api/receptionist, /api/appointments/walk-in | Day queue, walk-ins, urgency, fees and receipts |
| Doctor | /api/doctor | Assigned queue, start and complete |
| Owner | /api/admin | Staff, schedules, password resets, disabling, reports, audit events and TOTP enrollment |

The clinic uses Asia/Kolkata time and a 90-day booking horizon. Set weekly clinic days, hours and daily capacity on each doctor. One patient may have one active appointment per date. The counter serializes bookings for the day. A unique partial index protects assigned tickets, including cancelled visits. Ticket numbers stay fixed. Positions count waiting visits for the same doctor, with urgent visits first. Completed visits consume capacity. Cancelled visits free a place. Paid bookings require manual handling at reception and cannot be cancelled online. Fees are recorded in paise. There is no payment gateway or automated refund.

## Run locally

Use Node 22.13+ and a MongoDB replica set with transactions. For a disposable local run with isolated demo data, install dependencies and use the test harness below. For persistent development, use a separate database and copy server/.env.example to server/.env. Replace MONGO_URI and JWT_SECRET. Never reuse production secrets or commit an environment file.

```sh
npm ci --prefix client --legacy-peer-deps
npm ci --prefix server
npm ci --prefix qa --ignore-scripts
npm run build --prefix client
npm test --prefix server
node qa/node_modules/playwright/cli.js install chromium
node qa/run.cjs
```

The harness starts a temporary loopback replica set, generates synthetic accounts and isolated credentials, simulates email delivery and exercises the compiled app in Chromium. It downloads a MongoDB binary on first run. Windows uses installed Chrome. It ignores the hosted database and stops the replica set after testing. Screenshots go to qa/artifacts. The tests never need the real owner key. To work on the UI, start the server with `npm start --prefix server` and Vite with `npm start --prefix client` in separate terminals.

### Owner access

Generate a key and digest in a private terminal for a new installation. Store the first line in your password manager and set only the second line as CLINIC_OWNER_KEY_SHA256. Never place secrets in VITE_ variables. Rotate by generating a new pair, updating the digest and restarting.

```sh
node -e "const c=require('node:crypto'), k=c.randomBytes(32).toString('base64url'); console.log(k); console.log(c.createHash('sha256').update(k).digest('hex'))"
```

Visit /admin, sign in, and choose Set up authenticator. Save the enrollment secret privately before verifying a code. A new owner sign-in replaces the previous session. The browser holds the token in memory for up to 15 minutes. A refresh signs you out locally. Explicit sign-out revokes access in MongoDB. Ordinary accounts use one-hour HttpOnly cookies. Production requires HTTPS. Writes require the X-ClinicQ header set to 1. Staff edits invalidate previous logins. Only enable verified staff. Set a new password for pending accounts. Resolve active visits before disabling a doctor.

### Delivery and runtime

Set SERVE_CLIENT=true for single-origin deployment. GET /healthz checks database readiness. Use one Render instance for immediate server-sent events. A periodic refresh recovers missed events. To run the Docker image, use `docker build -t clinicq .` and `docker run --rm --env-file server/.env -p 5000:5000 clinicq` with a reachable development replica set and HTTPS reverse proxy for secure cookies.

Email is optional and off by default. Only configure RESEND_API_KEY and CLINIC_FROM with a verified sender, recipient permission and an approved sending budget. The patient must opt in. Booking confirmations use an idempotency key. The process checks for pending mail every 15 minutes while awake and sends next-day reminders. Free-tier sleep can delay or skip a reminder. Use a durable scheduler and verified patient addresses before relying on delivery.

## Evidence and tradeoffs

| Isolated check | Observed result |
|---|---|
| 50 simultaneous synthetic bookings for a single doctor and date | 50 successes and 50 distinct tickets |
| Two patients competing for one remaining slot | One success and one conflict |
| Duplicate submissions for one patient | One success and one conflict |
| Two concurrent fee requests | One payment and one conflict |
| Chromium workflow | Signup, booking, walk-in, priority, fee, consultation, display, completion and staff revocation |

The test harness reports local startup time, warm health-check latency and p95 booking latency on a single-node replica set. Hosted performance depends on the database region and whether the server is already running.

GitHub Actions checks pushes and pull requests to `main`. It audits all three dependency trees, runs server and browser tests, and builds the Docker image.
