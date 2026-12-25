const { change, queue } = require("./appointmentController");
const { now, fail } = require("../services/clinic");
exports.getQueue = queue;
exports.collectFees = (req, res) => {
  const amount = req.body?.feesAmount;
  const feePaise = Math.round(amount * 100);
  if (
    typeof amount !== "number" ||
    !Number.isSafeInteger(feePaise) ||
    feePaise < 1 ||
    feePaise > 100000000 ||
    feePaise / 100 !== amount
  )
    fail(400, "Enter a positive amount with up to two decimal places.");
  return change(
    req,
    res,
    { date: now().date, status: "waiting", paymentStatus: "pending" },
    { feePaise, feesAmount: amount, paymentStatus: "paid", paidAt: new Date() },
    "Payment recorded",
  );
};
exports.markEmergency = (req, res) =>
  change(
    req,
    res,
    { date: now().date, status: "waiting", isEmergency: false },
    { isEmergency: true },
    "Emergency prioritized",
  );
