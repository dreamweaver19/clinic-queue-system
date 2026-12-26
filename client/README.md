# ClinicQ web client

Follow the [local setup instructions](../README.md#run-the-app-locally) first. From this directory, run `npm start` to open Vite on port 3000. The development client calls `http://localhost:5000/api`.

For a separate API host, set `VITE_API_URL` to the full API base URL, including `/api`. Vite includes these settings in the browser bundle, so keep credentials on the server.

Run `npm run build` to generate `client/build`. When Express serves the app, the client uses `/api` on the same origin by default.

## Finding your way around

- `src/App.jsx` maps URLs to dashboards. `ProtectedRoute` redirects users to their own dashboard.
- `src/components/Booking.jsx` handles scheduled appointments and walk-ins.
- `src/components/Live.jsx` listens for queue changes and refreshes the current view.
- `src/pages/QueueDisplay.jsx` shows the practice queue for demo accounts and the public board for everyone else.
