const Appointment = require("../models/Appointment");
const User = require("../models/User");
const { now } = require("./clinic");
const mailReady = () =>
  !!(process.env.RESEND_API_KEY && process.env.CLINIC_FROM);
async function deliver(a, kind, send = fetch) {
  if (!a.notify || !mailReady() || a.status !== "waiting") return;
  const patient = await User.findById(a.patient).select("email");
  if (!patient) return;
  const result = await send("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Idempotency-Key": a.id + "-" + kind,
    },
    body: JSON.stringify({
      from: process.env.CLINIC_FROM,
      to: [patient.email],
      subject: "ClinicQ " + kind,
      text:
        "Your visit is scheduled for " +
        a.date +
        " (India time). Ticket #" +
        a.queueNumber +
        ". Sign in to check your current position.",
    }),
  });
  if (result.ok)
    await Appointment.updateOne(
      { _id: a.id },
      { $set: { [kind + "Sent"]: new Date() } },
    );
}
async function reminders() {
  if (!mailReady()) return;
  const tomorrow = now(new Date(Date.now() + 86400000)).date;
  const pending = await Appointment.find({
    notify: true,
    status: "waiting",
    date: { $gte: now().date },
    $or: [{ confirmationSent: null }, { date: tomorrow, reminderSent: null }],
  }).limit(30);
  for (const a of pending) {
    await deliver(a, a.confirmationSent ? "reminder" : "confirmation");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
module.exports = { deliver, mailReady, reminders };
