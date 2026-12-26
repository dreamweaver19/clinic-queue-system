const mongoose = require("mongoose");
const { now, bus } = require("./clinic");

async function clearOldDemoVisits(instant = new Date()) {
  // Use creation time so yesterday's practice bookings disappear even if
  // someone picked a future appointment date.
  const { date } = now(instant);
  const midnight = new Date(date + "T00:00:00+05:30");
  const { deletedCount } = await mongoose.model("DemoVisit").deleteMany({
    createdAt: { $lt: midnight },
  });
  // Keep today's counters to avoid reusing a ticket during a booking.
  await mongoose.model("DemoCounter").deleteMany({ _id: { $lt: date } });
  if (deletedCount) bus.emit("change");
  return deletedCount;
}

async function startDemoCleanup() {
  let lastRun;
  let busy = false;
  async function tick() {
    const instant = new Date();
    const { date } = now(instant);
    if (busy || lastRun === date) return;
    busy = true;
    try {
      await clearOldDemoVisits(instant);
      lastRun = date;
    } catch {
      console.warn("Demo cleanup failed. Retrying in one minute.");
    } finally {
      busy = false;
    }
  }
  await tick();
  setInterval(tick, 60000).unref();
}

module.exports = { clearOldDemoVisits, startDemoCleanup };
