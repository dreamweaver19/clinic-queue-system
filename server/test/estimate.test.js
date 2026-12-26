const { test } = require("node:test");
const assert = require("node:assert/strict");
const { typical, estimate } = require("../services/estimates");

test("Median ignores invalid visits and falls back for a small sample", () => {
  const rows = [0, 1, 11, 12, 120, 205].map((n) => ({
    startedAt: 0,
    completedAt: n * 60000,
  }));
  assert.deepEqual(typical(rows), { minutes: 12, samples: 4 });
  assert.equal(typical(rows.slice(0, 3)).minutes, 10);
});
test("Estimates account for the shift, current visit and queue", () => {
  const visit = {
    date: "2026-10-04",
    doctor: { shiftStart: "09:00" },
    ahead: 2,
  };
  const stats = { minutes: 12, samples: 5 };
  const start = new Date("2026-10-04T09:00:00+05:30");
  assert.equal(
    estimate(visit, stats, null, new Date(+start - 600000)).minutes,
    34,
  );
  assert.equal(
    estimate(visit, stats, { startedAt: start }, new Date(+start + 300000))
      .minutes,
    31,
  );
});
