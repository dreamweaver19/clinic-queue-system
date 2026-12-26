const mongoose = require("mongoose");
const OTP = require("otpauth");
const { createHash, randomBytes } = require("node:crypto");
const { audit, Audit, now } = require("./clinic");
const Appointment = require("../models/Appointment");
const Owner = mongoose.model(
  "Owner",
  new mongoose.Schema({
    _id: String,
    digest: String,
    expires: Number,
    secret: String,
    pending: String,
    lastCode: Number,
  }),
);
const hash = (token) =>
  createHash("sha256")
    .update(process.env.CLINIC_OWNER_KEY_SHA256)
    .update(token)
    .digest("hex");
const otp = (secret) =>
  new OTP.TOTP({ issuer: "ClinicQ", label: "Owner", secret });
const valid = (secret, code) =>
  typeof code === "string" &&
  /^\d{6}$/.test(code) &&
  otp(secret).validate({ token: code, window: 0 }) === 0;
async function login(req, res) {
  const state = await Owner.findById("owner");
  const step = Math.floor(Date.now() / 30000);
  if (state?.secret && !valid(state.secret, req.body.code))
    return res
      .status(401)
      .json({ message: "Enter a current authenticator code." });
  const token = randomBytes(32).toString("base64url"),
    expires = Date.now() + 900000;
  const condition = state?.secret
    ? { secret: state.secret, lastCode: { $lt: step } }
    : { secret: null };
  const result = await Owner.updateOne(
    { _id: "owner", ...condition },
    {
      $set: {
        digest: hash(token),
        expires,
        ...(state?.secret ? { lastCode: step } : {}),
      },
      $unset: { pending: 1 },
    },
    { upsert: !state },
  );
  if (!result.matchedCount && !result.upsertedCount)
    return res
      .status(401)
      .json({ message: "Wait for a new authenticator code." });
  await audit("Owner sign-in", "owner");
  res.json({ token, expires, mfa: !!state?.secret });
}
function mount(router) {
  router.use(async (req, res, next) => {
    const header = req.get("Authorization") || "";
    const digest = hash(header.slice(7));
    if (
      !header.startsWith("Bearer ") ||
      !(await Owner.exists({
        _id: "owner",
        digest,
        expires: { $gt: Date.now() },
      }))
    )
      return res.status(401).json({ message: "Owner sign-in required." });
    req.owner = { _id: "owner", digest };
    next();
  });
  router.delete("/session", async (req, res) => {
    await Owner.updateOne(req.owner, { $unset: { digest: 1, pending: 1 } });
    res.sendStatus(204);
  });
  router.post("/mfa", async (req, res) => {
    const state = await Owner.findOne(req.owner);
    if (!state || state.secret)
      return res
        .status(409)
        .json({ message: "Authenticator already enabled." });
    if (!req.body?.code) {
      const pending = new OTP.Secret({ size: 20 }).base32;
      await Owner.updateOne(
        { ...req.owner, secret: null },
        { $set: { pending } },
      );
      return res.json({ pending });
    }
    if (!state.pending || !valid(state.pending, req.body.code))
      return res
        .status(400)
        .json({ message: "Check your authenticator code." });
    const r = await Owner.updateOne(
      { ...req.owner, pending: state.pending },
      {
        $set: {
          secret: state.pending,
          lastCode: Math.floor(Date.now() / 30000),
        },
        $unset: { pending: 1 },
      },
    );
    if (!r.modifiedCount) return res.sendStatus(409);
    await audit("Authenticator enabled", "owner");
    res.json({ enabled: true });
  });
  router.get("/report", async (req, res) => {
    const { date } = now();
    const [stats] = await Appointment.aggregate([
      { $match: { date, status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          visits: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          paise: {
            $sum: {
              $ifNull: ["$feePaise", { $multiply: ["$feesAmount", 100] }],
            },
          },
          wait: {
            $avg: {
              $cond: [
                {
                  $and: [
                    { $ne: [{ $type: "$startedAt" }, "missing"] },
                    {
                      $eq: [
                        {
                          $dateToString: {
                            date: "$createdAt",
                            timezone: "Asia/Kolkata",
                            format: "%Y-%m-%d",
                          },
                        },
                        date,
                      ],
                    },
                  ],
                },
                { $subtract: ["$startedAt", "$createdAt"] },
                null,
              ],
            },
          },
        },
      },
    ]);
    res.json({
      date,
      stats: stats || {},
      clinic: await require("./insights").trends(false),
      demo: await require("./insights").trends(true),
      events: await Audit.find()
        .sort({ at: -1 })
        .limit(20)
        .select("action actor at"),
    });
  });
}
module.exports = { Owner, login, mount };
