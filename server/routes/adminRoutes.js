const express = require("express");
const { randomBytes, createHash, timingSafeEqual } = require("node:crypto");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();
const roles = ["doctor", "receptionist"];
const lifetime = 15 * 60 * 1000;
const owner = require("../services/owner");
const { audit, bus } = require("../services/clinic");
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.post(
  "/session",
  rateLimit({
    windowMs: lifetime,
    max: 10,
    skipSuccessfulRequests: true,
    message: { message: "Too many attempts. Try again in 15 minutes." },
  }),
  (req, res) => {
    const digest = process.env.CLINIC_OWNER_KEY_SHA256;
    const key = req.body?.key;
    if (
      !/^[a-f0-9]{64}$/.test(digest || "") ||
      typeof key !== "string" ||
      !/^[\w-]{43}$/.test(key) ||
      !timingSafeEqual(
        createHash("sha256").update(key).digest(),
        Buffer.from(digest, "hex"),
      )
    ) {
      return res.status(401).json({ message: "Owner key required" });
    }
    return owner.login(req, res);
  },
);
owner.mount(router);
const staffOnly = { role: { $in: roles } };
function publicFields({
  demo,
  _id,
  name,
  email,
  role,
  staffStatus,
  days,
  capacity,
  shiftStart,
  shiftEnd,
}) {
  return {
    demo,
    _id,
    name,
    email,
    role,
    days,
    capacity,
    shiftStart,
    shiftEnd,
    status: staffStatus || "pending",
  };
}
router.get("/staff", async (req, res) => {
  const staff = await User.find(staffOnly)
    .select(
      "demo name email role staffStatus days capacity shiftStart shiftEnd",
    )
    .sort({ name: 1 });
  res.json(staff.map(publicFields));
});

async function save(req, res) {
  const { id } = req.params;
  const { name, email, role, password = "", status } = req.body || {};
  const invalid = (message) => res.status(400).json({ message });
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.length > 100 ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return invalid("Enter a full name and valid email address.");
  }
  if (!roles.includes(role) || !["active", "disabled"].includes(status)) {
    return invalid("Choose a staff role and access status.");
  }
  if (id && !/^[a-f\d]{24}$/i.test(id)) return invalid("Invalid staff ID.");
  const staff = id ? await User.findOne({ _id: id, ...staffOnly }) : new User();
  if (!staff)
    return res.status(404).json({ message: "Staff member not found." });
  if (
    typeof password !== "string" ||
    ((!id || !staff.staffStatus || password) &&
      (password.trim().length < 12 || Buffer.byteLength(password) > 72))
  ) {
    return invalid(
      "Set a password of at least 12 characters and at most 72 bytes.",
    );
  }
  if (!id && req.body.demo === true) staff.demo = true;
  if (roles.includes(role)) {
    const {
      days = staff.days,
      capacity = staff.capacity,
      shiftStart = staff.shiftStart,
      shiftEnd = staff.shiftEnd,
    } = req.body;
    if (
      !Array.isArray(days) ||
      !days.length ||
      days.some((d) => !Number.isInteger(d) || d < 0 || d > 6) ||
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 200 ||
      ![shiftStart, shiftEnd].every(
        (t) =>
          typeof t === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t),
      ) ||
      shiftStart >= shiftEnd
    )
      return invalid("Check days, shift times and capacity (1 to 200).");
    Object.assign(staff, { days, capacity, shiftStart, shiftEnd });
  }
  staff.name = name.trim();
  staff.email = email.trim().toLowerCase();
  staff.role = role;
  staff.staffStatus = status;
  if (password) staff.password = await bcrypt.hash(password, 12);
  staff.sessionVersion = (staff.sessionVersion || 0) + 1;
  await staff.save();
  await audit(id ? "Staff updated" : "Staff created", "owner", staff.id);
  bus.emit("change");
  res.status(id ? 200 : 201).json(publicFields(staff));
}
router.post("/demo-patient", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !/^[-a-z0-9.]+@clinicq[.]example$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password) > 72
  )
    return res.sendStatus(400);
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    role: "patient",
    demo: true,
  });
  await audit("Demo patient created", "owner", user.id);
  res.status(201).json({ id: user.id, role: user.role, demo: user.demo });
});
router.post("/staff", save);
router.put("/staff/:id", save);
router.use((err, req, res, next) => {
  if (err.code === 11000)
    return res.status(409).json({ message: "Email already in use." });
  if (err.name === "VersionError")
    return res.status(409).json({ message: "Reload the directory and retry." });
  console.error("Staff operation failed", err.name);
  res.status(500).json({ message: "Could not complete the staff request." });
});
module.exports = router;
