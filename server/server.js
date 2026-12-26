if (process.env.NODE_ENV !== "test") require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const receptionistRoutes = require("./routes/receptionistRoutes");

const app = express();

// Render forwards the client IP through its proxy. The login limit uses that IP.
if (process.env.RENDER) app.set("trust proxy", 1);

app.use(helmet());
app.use((req, res, next) => {
  req.id = require("node:crypto").randomUUID();
  res.set("X-Request-ID", req.id);
  if (req.path.startsWith("/api/")) {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("X-ClinicQ") !== "1"
    )
      return res.status(403).json({ message: "Use the ClinicQ app." });
  }
  next();
});
app.use(
  cors({
    origin:
      process.env.CLIENT_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      "http://localhost:3000",
    credentials: true,
  }),
);

app.use(express.json({ limit: "10kb" }));

if (process.env.NODE_ENV !== "test") {
  app.use(morgan(":method :status :response-time ms"));
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { message: "Too many attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

require("./services/docs")(app);
app.get("/api/events", require("./services/clinic").stream);
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/receptionist", receptionistRoutes);

app.get("/healthz", (req, res) => {
  const ready = require("mongoose").connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});

if (process.env.SERVE_CLIENT === "true") {
  const path = require("node:path");
  const client = path.resolve(__dirname, "../client/build");
  app.use(express.static(client));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
    if (!req.accepts("html")) return next();
    res.sendFile(path.join(client, "index.html"));
  });
}

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Clinic Queue API running" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  // Wait for the unique ticket indexes before accepting bookings.
  await Promise.all(
    Object.values(require("mongoose").models).map((m) => m.init()),
  );
  await require("./services/demoCleanup").startDemoCleanup();
  require("./services/cache").connectCache();
  const mail = require("./services/mail");
  if (mail.mailReady()) {
    const tick = () =>
      mail.reminders().catch(() => console.warn("Mail retry pending"));
    tick();
    setInterval(tick, 900000).unref();
  }
  app.listen(PORT, () => {
    console.log(
      `Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`,
    );
  });
});
