const mongoose = require("mongoose");
const { now, fail } = require("./clinic");
const { randomUUID } = require("node:crypto");

const Session = mongoose.model(
  "Usage",
  new mongoose.Schema({
    _id: String,
    role: String,
    demo: Boolean,
    date: { type: String, index: true },
    rating: Number,
    topic: String,
    at: { type: Date, default: Date.now, expires: "90d" },
  }),
);
async function record(user) {
  const id = randomUUID();
  try {
    await Session.create({
      _id: id,
      role: user.role,
      demo: !!user.demo,
      date: now().date,
    });
  } catch {
    console.warn("Usage count unavailable");
  }
  return id;
}
async function feedback(req, res) {
  const { rating, topic } = req.body || {};
  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !["Booking", "Check-in", "Queue", "Navigation", "Other"].includes(topic)
  )
    fail(400, "Choose a rating and topic.");
  if (!req.usageId) fail(409, "Sign in again to rate this session.");
  const result = await Session.updateOne(
    { _id: req.usageId, rating: null },
    { $set: { rating, topic } },
  );
  if (!result.modifiedCount)
    fail(409, "This session has already been rated or has expired.");
  res.sendStatus(204);
}
async function trends(demo) {
  const Model = mongoose.model(demo ? "DemoVisit" : "Appointment");
  const dates = Array.from(
    { length: 30 },
    (_, i) => now(new Date(Date.now() - (29 - i) * 86400000)).date,
  );
  const date = { $gte: dates[0], $lte: dates.at(-1) };
  const [visits, usage, topics] = await Promise.all([
    Model.aggregate([
      { $match: { date, status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: "$date",
          visits: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          arrivals: {
            $sum: { $cond: [{ $ifNull: ["$checkedInAt", false] }, 1, 0] },
          },
          fees: {
            $sum: {
              $ifNull: ["$feePaise", { $multiply: ["$feesAmount", 100] }],
            },
          },
        },
      },
    ]),
    Session.aggregate([
      { $match: { date, demo } },
      {
        $group: {
          _id: "$date",
          signins: { $sum: 1 },
          votes: { $sum: { $cond: ["$rating", 1, 0] } },
          score: { $sum: "$rating" },
        },
      },
    ]),
    Session.aggregate([
      { $match: { date, demo, rating: { $gte: 1 } } },
      {
        $group: {
          _id: "$topic",
          votes: { $sum: 1 },
          average: { $avg: "$rating" },
        },
      },
      { $sort: { votes: -1 } },
    ]),
  ]);
  return {
    days: dates.map((day) => ({
      date: day,
      ...visits.find((v) => v._id === day),
      ...usage.find((v) => v._id === day),
    })),
    topics,
  };
}
module.exports = { record, feedback, trends };
