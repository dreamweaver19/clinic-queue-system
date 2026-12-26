const mongoose = require("mongoose");
const { EventEmitter } = require("node:events");
const bus = new EventEmitter();
bus.setMaxListeners(0);
const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
function now(instant = new Date()) {
  const parts = Object.fromEntries(
    clock.formatToParts(instant).map((p) => [p.type, p.value]),
  );
  return {
    date: [parts.year, parts.month, parts.day].join("-"),
    time: parts.hour + ":" + parts.minute,
  };
}
function valid(date) {
  return (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !isNaN(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}
function fail(status, message) {
  throw Object.assign(new Error(message), { status, clientSafe: true });
}
function checkDate(date) {
  if (
    !valid(date) ||
    date < now().date ||
    date > now(new Date(Date.now() + 90 * 86400000)).date
  )
    fail(400, "Choose a valid clinic date within the next 90 days.");
}
function available(doctor, date) {
  return (
    doctor.days.includes(new Date(date).getUTCDay()) &&
    (date !== now().date ||
      doctor.shiftEnd === "23:59" ||
      now().time < doctor.shiftEnd)
  );
}
const Audit = mongoose.model(
  "Audit",
  new mongoose.Schema({
    action: String,
    actor: String,
    target: String,
    at: { type: Date, default: Date.now, index: true },
  }),
);
async function audit(action, actor, target) {
  if (mongoose.connection.readyState !== 1) return;
  try {
    await Audit.create({
      action,
      actor: String(actor),
      target: String(target || ""),
    });
  } catch {
    console.error("Audit write failed", action);
  }
}
function stream(req, res) {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  const send = () => res.write("data: refresh\n\n");
  const timer = setInterval(() => res.write(": keepalive\n\n"), 25000);
  bus.on("change", send);
  send();
  res.on("close", () => {
    clearInterval(timer);
    bus.off("change", send);
  });
}
module.exports = {
  now,
  valid,
  checkDate,
  available,
  fail,
  Audit,
  audit,
  bus,
  stream,
};
