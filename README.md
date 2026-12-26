# ClinicQ

[Try the demo](https://dreamweaver19-clinic-queue.onrender.com/) · [API docs](https://dreamweaver19-clinic-queue.onrender.com/docs) · [OpenAPI spec](https://dreamweaver19-clinic-queue.onrender.com/openapi.json)

ClinicQ handles appointments and walk-ins for a single clinic. Each doctor has a queue. Reception can see all of them, record fees and flag urgent visits. The [waiting room display](https://dreamweaver19-clinic-queue.onrender.com/display) shows ticket numbers without patient names.

## Try a visit from start to finish

Choose a role under **Try a demo**. No password is needed. Everyone using the demo shares a separate practice queue, so please use fictional details. Practice visits reset at midnight in India or when the service next starts. This includes bookings for future dates.

1. Choose **Patient** and book a visit with Dr Aditi Sharma for today. Note the ticket number.
2. Sign out and choose **Receptionist**. Find the ticket and record a fee. This just marks the visit as paid. No money changes hands.
3. Sign out and choose **Doctor**. Start the consultation, open **Queue Display** to see the ticket being served, then mark the consultation complete.

If another visitor has already booked today's demo appointment, continue with that ticket or add a walk-in at reception. To watch several dashboards update together, open them in separate browser profiles.

## Why ticket numbers stay fixed

Say you hold ticket 12 and the person ahead of you cancels. You move up one place, but your ticket still says 12. If a doctor needs to see an urgent case first, the order can change again.

ClinicQ calculates how many people are waiting ahead of you for the same doctor. It puts urgent visits first, then sorts by ticket number. Cancellations free up a place in the doctor's schedule. Completed visits still count toward the daily limit.

The Express API assigns tickets inside a MongoDB transaction. Two bookings for the same day update the same counter, so a retry checks capacity again before taking the last place. A unique index also prevents duplicate tickets. This keeps the rules simple for a single clinic, though the daily counter can become a bottleneck on busy days.

## How the app fits together

```mermaid
flowchart LR
    UI[React dashboards] -->|HTTPS| API[Express]
    API -->|Visits and sessions| DB[(MongoDB)]
    API -->|Refresh events| UI
    Board[Waiting room] -->|Request ticket numbers| API
    API -. Optional email .-> Mail[Resend]
```

The server sends a refresh signal when the queue changes. Each screen then requests the data its user can see. A periodic refresh covers missed events.

| Role | What they can do |
| --- | --- |
| Patient | Book up to 90 days ahead, check their place, cancel an unpaid waiting visit and download receipts |
| Receptionist | Register walk-ins, assign unclaimed visits, flag emergencies and record fees |
| Doctor | See assigned visits and start or finish one consultation at a time |
| Owner | Manage staff access and shifts, review daily totals and check recent activity |

All schedules use India Standard Time. A patient can have one active booking per day. Reception handles questions about paid visits because the app doesn't issue refunds.

## Run the app locally

Use Node.js 22.13 or later and a MongoDB replica set. Booking uses transactions, so a standalone MongoDB server won't work.

```sh
npm ci --prefix server
npm ci --prefix client --legacy-peer-deps
```

Copy `server/.env.example` to `server/.env`. Set `MONGO_URI` to a development database and generate a private `JWT_SECRET`. Follow the [owner setup guide](server/README.md) to create a doctor and assign a shift before booking your first visit.

Run `npm start --prefix server` in one terminal and `npm start --prefix client` in another. Open [localhost:3000](http://localhost:3000). The hosted demo accounts aren't created automatically in a new database.

See the [client guide](client/README.md) for Vite settings and the [server guide](server/README.md) for authentication, Docker and email.

See [SECURITY.md](SECURITY.md) to report a security issue privately.

## Run the tests

The browser tests start a temporary MongoDB replica set and create their own accounts. You can run them without a hosted database or owner key. The first run downloads MongoDB. On Windows the tests use installed Chrome. On other platforms, install Chromium with the command below.

```sh
npm ci --prefix qa --ignore-scripts
npm run build --prefix client
npm test --prefix server
node qa/node_modules/playwright/cli.js install chromium
node qa/run.cjs
```

The suite books 50 visits at once and checks that all 50 tickets are different. It also checks what happens when two people request the last place or two receptionists record the same payment. In both races, one request should succeed and the other should return HTTP 409.

The browser tests cover the visit from registration through consultation, all three demo buttons and staff deactivation. Screenshots go to `qa/artifacts`. Timings in the test output describe the local run. GitHub Actions runs these checks, dependency audits and a Docker build on pushes and pull requests to `main`.
