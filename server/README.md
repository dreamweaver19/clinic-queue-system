# Running the ClinicQ API

Express listens on port 5000 by default. The [route reference](https://dreamweaver19-clinic-queue.onrender.com/docs) lists the request fields and access rules. Send the `X-ClinicQ: 1` header on requests that change data.

## Set up the owner

For a new installation, run this command in a private terminal.

```sh
node -e "const c=require('node:crypto'), k=c.randomBytes(32).toString('base64url'); console.log(k); console.log(c.createHash('sha256').update(k).digest('hex'))"
```

Save the first line in a password manager. Put the second line in `CLINIC_OWNER_KEY_SHA256` in `server/.env`. Restart the server and sign in at `/admin` with the first line. To rotate the key, generate another pair, replace the digest and restart.

Choose **Add staff**, select **Doctor**, then set the working days, shift times and daily capacity. Add a receptionist to record fees. Both roles use the regular email sign-in form. Review outstanding appointments before disabling a doctor.

You can enable two-factor authentication under **Security**. Keep a private backup of the authenticator setup key before verifying the first code.

## Sessions

The owner can have one active session. Signing in again replaces it. The browser keeps the token in memory for up to 15 minutes. Reloading clears the local token. Signing out revokes it on the server.

Patient and staff sessions use one-hour HttpOnly cookies. Editing a staff account invalidates its earlier sessions. Production cookies require HTTPS.

## Booking and payment

```mermaid
sequenceDiagram
    Patient->>API: Choose doctor and date
    API->>MongoDB: Increment the daily counter in a transaction
    API->>MongoDB: Check schedule, duplicate bookings and capacity
    MongoDB-->>API: Commit or roll back
    API-->>Patient: Return the ticket
    Reception->>API: Record the fee in rupees
    Doctor->>API: Start the paid visit
    API-->>Display: Signal a queue change
    Doctor->>API: Complete the visit
```

The server stores fees in integer paise. A patient can download their receipt after reception records the payment. Demo visits have separate tickets and receipts.

## Deployment

Set `SERVE_CLIENT=true` to serve the Vite build through Express. Check `GET /healthz` for database readiness. Queue events are local to the server process. Multiple instances would need a shared event channel for immediate updates.

To build and run the image from the repository root, use a development replica set reachable from the container. Set `NODE_ENV=production` and configure HTTPS and the client origin for production use.

```sh
docker build -t clinicq .
docker run --rm --env-file server/.env -p 5000:5000 clinicq
```

## Optional email

Set `RESEND_API_KEY` and `CLINIC_FROM` only if you have a verified sender. Patients can opt in when booking. The server checks for pending confirmations and next-day reminders every 15 minutes while running. A sleeping server may miss a reminder. Demo visits never send email.
