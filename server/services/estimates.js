const { createHash } = require("node:crypto");
const { durationStats } = require("./cache");
const { now } = require("./clinic");

function typical(rows) {
  const values = rows
    .map((r) => (r.completedAt - r.startedAt) / 60000)
    .filter((n) => n >= 1 && n <= 180)
    .sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const minutes =
    values.length < 3
      ? 10
      : Math.round(
          (values[mid] + values[Math.floor((values.length - 1) / 2)]) / 2,
        );
  return { minutes, samples: values.length };
}

function estimate(visit, stats, current, instant) {
  const start = Date.parse(
    visit.date + "T" + visit.doctor.shiftStart + ":00+05:30",
  );
  const beforeShift = Math.max(0, Math.ceil((start - instant) / 60000));
  const remaining = current
    ? Math.max(
        1,
        stats.minutes - Math.floor((instant - current.startedAt) / 60000),
      )
    : 0;
  return {
    minutes: Math.max(beforeShift, remaining) + stats.minutes * visit.ahead,
    samples: stats.samples,
    typical: stats.minutes,
  };
}

async function predict(visits, Appointment) {
  const instant = new Date();
  const { date, time } = now(instant);
  const visit = visits.find(
    (v) =>
      v.status === "waiting" &&
      v.date === date &&
      v.doctor?.shiftStart &&
      v.ahead != null,
  );
  if (
    !visit ||
    (visit.doctor.shiftEnd !== "23:59" && time >= visit.doctor.shiftEnd)
  )
    return;
  const doctor = visit.doctor._id;
  const key =
    "clinicq:duration:" +
    createHash("sha256")
      .update(Appointment.modelName + ":" + doctor)
      .digest("hex");
  const [stats, current] = await Promise.all([
    durationStats(key, async () =>
      typical(
        await Appointment.find({
          doctor,
          status: "completed",
          startedAt: { $type: "date" },
          completedAt: { $type: "date" },
        })
          .select("startedAt completedAt")
          .sort("-completedAt")
          .limit(30)
          .lean(),
      ),
    ),
    Appointment.findOne({
      doctor,
      date,
      status: "in-progress",
      startedAt: { $type: "date" },
    })
      .select("startedAt")
      .lean(),
  ]);
  visit.estimate = estimate(visit, stats, current, instant);
}
module.exports = { typical, estimate, predict };
