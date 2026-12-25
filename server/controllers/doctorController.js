const { change, queue } = require("./appointmentController");
const { now, fail, available } = require("../services/clinic");
exports.getDailyQueue = queue;
exports.startConsultation = (req, res) => {
  const { date, time } = now();
  if (!available(req.user, date) || time < req.user.shiftStart)
    fail(409, "Consultations must start during your shift.");
  return change(
    req,
    res,
    { doctor: req.user._id, date, status: "waiting", paymentStatus: "paid" },
    { status: "in-progress", startedAt: new Date() },
    "Consultation started",
  );
};
exports.completeConsultation = (req, res) =>
  change(
    req,
    res,
    { doctor: req.user._id, status: "in-progress" },
    { status: "completed", completedAt: new Date() },
    "Consultation completed",
  );
