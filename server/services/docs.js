const dist = require("swagger-ui-dist");
const routes = [
  [
    "post",
    "/api/appointments/pass/{id}",
    "Patient",
    "Create a five-minute pass for today's visit",
  ],
  [
    "post",
    "/api/appointments/check-in",
    "Receptionist",
    "Redeem a patient pass once",
    "code",
  ],
  [
    "post",
    "/api/users/feedback",
    "Session",
    "Rate this session once from 1 to 5",
    "rating topic",
  ],
  [
    "post",
    "/api/auth/demo",
    "Public",
    "Sign in to a shared practice account (patient, doctor or receptionist)",
    "role",
  ],
  [
    "get",
    "/api/appointments/queue/demo/{date}",
    "Demo",
    "Practice queue for signed-in demo users",
  ],
  [
    "post",
    "/api/admin/demo-patient",
    "Owner",
    "Create an isolated practice patient",
    "name email password",
  ],
  ["get", "/healthz", "Public", "Check database readiness"],
  ["get", "/api/events", "Public", "Subscribe to ticket refresh signals"],
  [
    "get",
    "/api/appointments/queue/public/{date}",
    "Public",
    "Today's anonymous ticket board",
  ],
  [
    "post",
    "/api/auth/register",
    "Public",
    "Register a patient",
    "name email password",
  ],
  [
    "post",
    "/api/auth/login",
    "Public",
    "Set a one-hour session cookie",
    "email password",
  ],
  ["post", "/api/auth/logout", "Account", "Clear the session cookie"],
  ["get", "/api/users/profile", "Account", "Current profile"],
  [
    "get",
    "/api/appointments/options",
    "Patient or reception",
    "Available shifts and remaining capacity",
  ],
  ["get", "/api/appointments/my", "Patient", "Visits and waiting positions"],
  [
    "post",
    "/api/appointments/book",
    "Patient",
    "Book a dated ticket",
    "doctor date notify?",
  ],
  [
    "delete",
    "/api/appointments/cancel/{id}",
    "Patient",
    "Cancel an unpaid waiting ticket",
  ],
  [
    "get",
    "/api/appointments/receipt/{id}",
    "Patient or reception",
    "Download a paid receipt",
  ],
  [
    "put",
    "/api/appointments/assign/{id}",
    "Reception",
    "Assign a previously unassigned visit",
    "doctor",
  ],
  [
    "post",
    "/api/appointments/walk-in",
    "Reception",
    "Register a visitor for today",
    "doctor name",
  ],
  [
    "get",
    "/api/receptionist/queue/{date}",
    "Reception",
    "Queue across doctors",
  ],
  [
    "put",
    "/api/receptionist/emergency/{id}",
    "Reception",
    "Prioritize a waiting visitor",
  ],
  [
    "put",
    "/api/receptionist/collect/{id}",
    "Reception",
    "Record a manual payment in INR",
    "feesAmount",
  ],
  ["get", "/api/doctor/queue/{date}", "Doctor", "Assigned visits only"],
  [
    "put",
    "/api/doctor/start/{id}",
    "Doctor",
    "Start a paid visit during your shift",
  ],
  [
    "put",
    "/api/doctor/complete/{id}",
    "Doctor",
    "Finish the active consultation",
  ],
  [
    "post",
    "/api/admin/session",
    "Public",
    "Authenticate the clinic owner",
    "key code?",
  ],
  ["delete", "/api/admin/session", "Owner", "Revoke owner access"],
  [
    "post",
    "/api/admin/mfa",
    "Owner",
    "Start or confirm authenticator enrollment",
    "code?",
  ],
  ["get", "/api/admin/report", "Owner", "Clinic metrics and recent activity"],
  ["get", "/api/admin/staff", "Owner", "Staff directory"],
  [
    "post",
    "/api/admin/staff",
    "Owner",
    "Create a doctor or receptionist",
    "name email role password status days? capacity? shiftStart? shiftEnd?",
  ],
  [
    "put",
    "/api/admin/staff/{id}",
    "Owner",
    "Update a staff account and revoke previous sessions",
    "name email role password? status days? capacity? shiftStart? shiftEnd?",
  ],
];
const spec = {
  openapi: "3.0.3",
  info: {
    title: "ClinicQ API",
    version: "2.0.0",
    description:
      "Use YYYY-MM-DD for dates. The clinic runs on India Standard Time. Include the X-ClinicQ header with a value of 1 when changing data.",
  },
  components: {
    securitySchemes: {
      session: { type: "apiKey", in: "cookie", name: "clinic_session" },
      owner: { type: "http", scheme: "bearer" },
    },
  },
  paths: {},
};
for (const [method, path, tag, summary, fields] of routes) {
  const parameters = Array.from(path.matchAll(/\{(\w+)\}/g), (m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
  if (path.endsWith("/options"))
    parameters.push({
      name: "date",
      in: "query",
      schema: { type: "string", format: "date" },
    });
  const status = path.includes("/assign/")
    ? 204
    : (method === "delete" && path.endsWith("session")) ||
        path.endsWith("logout") ||
        path.endsWith("feedback")
      ? 204
      : method === "post" && /register|book|walk-in|staff/.test(path)
        ? 201
        : 200;
  const op = {
    summary,
    tags: [tag],
    parameters,
    security:
      tag === "Public"
        ? []
        : tag === "Owner"
          ? [{ owner: [] }]
          : [{ session: [] }],
    responses: {
      [status]: { description: "Success" },
      default: { description: "Request rejected" },
    },
  };
  if (fields) {
    const names = fields.split(" ");
    const properties = Object.fromEntries(
      names.map((f) => {
        const k = f.replace("?", "");
        return [
          k,
          k === "days"
            ? { type: "array", items: { type: "integer" } }
            : {
                type:
                  {
                    notify: "boolean",
                    feesAmount: "number",
                    capacity: "integer",
                    rating: "integer",
                  }[k] || "string",
              },
        ];
      }),
    );
    const required = names.filter((f) => !f.endsWith("?"));
    op.requestBody = {
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties,
            ...(required.length ? { required } : {}),
          },
        },
      },
    };
  }
  (spec.paths[path] ??= {})[method] = op;
}
module.exports = (app) => {
  app.get("/openapi.json", (req, res) => res.json(spec));
  app.get("/docs", (req, res) =>
    res
      .type("html")
      .send(
        '<!doctype html><title>ClinicQ API</title><link rel="stylesheet" href="/docs/swagger-ui.css"><main id="api"></main><script src="/docs/swagger-ui-bundle.js"></script><script src="/docs/init.js"></script>',
      ),
  );
  app.get("/docs/init.js", (req, res) =>
    res
      .type("js")
      .send(
        'SwaggerUIBundle({url:"/openapi.json",dom_id:"#api",validatorUrl:null,supportedSubmitMethods:[]})',
      ),
  );
  for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"])
    app.get("/docs/" + file, (req, res) =>
      res.sendFile(file, { root: dist.getAbsoluteFSPath() }),
    );
};
