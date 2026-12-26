const { randomBytes, createHash } = require("node:crypto");
const { scope } = require("./appointmentController");
const { fail, now, bus, audit } = require("../services/clinic");
const digest = (code) => createHash("sha256").update(code).digest("hex");
const eligible = () => ({
  date: now().date,
  status: "waiting",
  checkedInAt: null,
});
exports.issue = async (req, res) => {
  const code = randomBytes(6).toString("hex").toUpperCase();
  const expires = new Date(Date.now() + 5 * 60000);
  const { Appointment } = scope(req);
  const result = await Appointment.updateOne(
    { ...eligible(), patient: req.user._id, _id: req.params.id },
    { $set: { passHash: digest(code), passExpires: expires } },
  );
  if (!result.matchedCount)
    fail(409, "Choose a waiting visit for today that hasn't been checked in.");
  res.json({ code, expires });
};
exports.redeem = async (req, res) => {
  const { Appointment } = scope(req);
  const code = req.body?.code;
  if (typeof code !== "string" || !/^[A-F0-9]{12}$/.test(code))
    fail(400, "Enter the twelve characters shown under the QR code.");
  const visit = await Appointment.findOneAndUpdate(
    { ...eligible(), passHash: digest(code), passExpires: { $gt: new Date() } },
    {
      $set: { checkedInAt: new Date() },
      $unset: { passHash: 1, passExpires: 1 },
    },
    { returnDocument: "after" },
  );
  if (!visit) fail(409, "This pass is invalid, expired or already used.");
  bus.emit("change");
  await audit("Patient checked in", req.user.role, visit.id);
  res.json({ queueNumber: visit.queueNumber });
};
