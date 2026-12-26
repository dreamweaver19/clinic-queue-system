const mongoose = require("mongoose");
const ClinicVisit = require("../models/Appointment");
const User = require("../models/User");
const {
  now,
  valid,
  checkDate,
  available,
  fail,
  bus,
  audit,
} = require("../services/clinic");
const { mailReady, deliver } = require("../services/mail");
const ClinicCounter = mongoose.model(
  "DayCounter",
  new mongoose.Schema({
    _id: String,
    value: Number,
    assignmentRevision: Number,
  }),
);
const order = { isEmergency: -1, queueNumber: 1, _id: 1 };
// Only the server-side user record selects a data set. Never accept a mode from the request body.
const DemoVisit = mongoose.model("DemoVisit", ClinicVisit.schema.clone());
const DemoCounter = mongoose.model("DemoCounter", ClinicCounter.schema.clone());
function scope(req) {
  const demo = req.user?.demo === true;
  return {
    Appointment: demo ? DemoVisit : ClinicVisit,
    Counter: demo ? DemoCounter : ClinicCounter,
    active: {
      role: "doctor",
      staffStatus: "active",
      demo: demo ? true : { $ne: true },
    },
  };
}
exports.scope = scope;
const live = { $in: ["waiting", "in-progress"] };
exports.options = async (req, res) => {
  const { Appointment, active } = scope(req);
  const date = req.query.date || now().date;
  checkDate(date);
  const doctors = await User.find(active)
    .select("name capacity days shiftStart shiftEnd")
    .sort("name");
  const counts = await Appointment.aggregate([
    { $match: { date, status: { $ne: "cancelled" } } },
    { $group: { _id: "$doctor", n: { $sum: 1 } } },
  ]);
  res.json({
    mailReady: !req.user.demo && mailReady(),
    date,
    doctors: doctors
      .filter((d) => available(d, date))
      .map((d) => ({
        id: d.id,
        name: d.name,
        start: d.shiftStart,
        end: d.shiftEnd,
        remaining: Math.max(
          0,
          d.capacity - (counts.find((c) => String(c._id) === d.id)?.n || 0),
        ),
      })),
  });
};
exports.bookAppointment = async (req, res) => {
  const { Appointment, Counter, active } = scope(req);
  const walk = req.user.role === "receptionist";
  const { doctor, name, notify } = req.body || {};
  const date = walk ? now().date : req.body?.date;
  checkDate(date);
  if (!mongoose.isObjectIdOrHexString(doctor)) fail(400, "Choose a doctor.");
  if (
    walk &&
    (typeof name !== "string" || name.trim().length < 2 || name.length > 100)
  )
    fail(400, "Enter the visitor’s full name.");
  const last = await Appointment.findOne({ date })
    .sort("-queueNumber")
    .select("queueNumber");
  try {
    await Counter.updateOne(
      { _id: date },
      { $max: { value: last?.queueNumber || 0 } },
      { upsert: true },
    );
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
  // The counter write serializes bookings for this day across instances.
  const appointment = await mongoose.connection.transaction(async (session) => {
    const ticket = await Counter.findByIdAndUpdate(
      date,
      { $inc: { value: 1 } },
      { returnDocument: "after", session },
    );
    const doc = await User.findOne({ _id: doctor, ...active }).session(session);
    if (!doc || !available(doc, date))
      fail(409, "Doctor unavailable on this date.");
    if (
      !walk &&
      (await Appointment.exists({
        patient: req.user._id,
        date,
        status: live,
      }).session(session))
    )
      fail(409, "You already have an active booking that day.");
    if (
      (await Appointment.countDocuments({
        doctor,
        date,
        status: { $ne: "cancelled" },
      }).session(session)) >= doc.capacity
    )
      fail(409, "No places left for this doctor.");
    const record = new Appointment({
      date,
      doctor,
      queueNumber: ticket.value,
      ...(walk
        ? { walkIn: name.trim() }
        : {
            patient: req.user._id,
            notify: notify === true && !req.user.demo && mailReady(),
          }),
    });
    return record.save({ session });
  });
  bus.emit("change");
  if (appointment.notify)
    deliver(appointment, "confirmation").catch(() =>
      console.warn("Confirmation pending"),
    );
  await audit(
    walk ? "Walk-in added" : "Visit booked",
    req.user.role,
    appointment.id,
  );
  res.status(201).json({ appointment });
};
exports.getMyAppointments = async (req, res) => {
  const { Appointment } = scope(req);
  const visits = await Appointment.find({ patient: req.user._id })
    .populate("doctor", "name shiftStart shiftEnd")
    .sort("-createdAt")
    .lean();
  const waiting = await Appointment.find({
    status: "waiting",
    date: {
      $in: visits.filter((v) => v.status === "waiting").map((v) => v.date),
    },
  })
    .select("doctor date")
    .sort(order)
    .lean();
  const counts = new Map(),
    ahead = new Map();
  for (const a of waiting) {
    const k = a.date + ":" + a.doctor;
    const n = counts.get(k) || 0;
    ahead.set(String(a._id), n);
    counts.set(k, n + 1);
  }
  for (const v of visits) v.ahead = ahead.get(String(v._id));
  await require("../services/estimates").predict(visits, Appointment);
  res.json(visits);
};
exports.change = async (req, res, where, update, action) => {
  const { Appointment } = scope(req);
  const visit = await Appointment.findOneAndUpdate(
    { _id: req.params.id, ...where },
    { $set: update },
    { returnDocument: "after", runValidators: true },
  );
  if (!visit)
    fail(409, "Visit unavailable or already updated. Refresh the queue.");
  bus.emit("change");
  await audit(action, req.user.role + ":" + req.user.id, visit.id);
  res.json({ message: action });
};
exports.cancelAppointment = (req, res) =>
  exports.change(
    req,
    res,
    { patient: req.user._id, status: "waiting", paymentStatus: "pending" },
    { status: "cancelled" },
    "Booking cancelled",
  );
exports.getPublicQueue = async (req, res) => {
  const { Appointment } = scope(req);
  const date = now().date;
  if (req.params.date !== date) fail(400, "Only today's queue is public.");
  const rows = await Appointment.find({ date, status: live })
    .sort(order)
    .select("queueNumber status -_id")
    .lean();
  res.json(rows);
};
exports.queue = async (req, res) => {
  const { Appointment } = scope(req);
  const date = req.params.date;
  if (!valid(date)) fail(400, "Invalid date.");
  const visits = await Appointment.find({
    date,
    status: { $ne: "cancelled" },
    ...(req.user.role === "doctor" ? { doctor: req.user._id } : {}),
  })
    .populate("patient doctor", "name")
    .sort(order);
  res.json(visits);
};
exports.receipt = async (req, res) => {
  const { Appointment } = scope(req);
  const a = await Appointment.findOne({
    _id: req.params.id,
    paymentStatus: "paid",
    ...(req.user.role === "patient" ? { patient: req.user._id } : {}),
  }).populate("doctor", "name");
  if (!a) fail(404, "Receipt unavailable.");
  res
    .attachment("ClinicQ-" + a.id + ".txt")
    .type("text/plain")
    .send(
      [
        req.user.demo
          ? "ClinicQ | DEMO ONLY - No payment taken"
          : "ClinicQ | Fee receipt",
        "Receipt " + a.id,
        "Visit " + a.date,
        "Ticket #" + a.queueNumber,
        "Doctor " + (a.doctor?.name || "Clinic"),
        "Paid INR " + ((a.feePaise ?? a.feesAmount * 100) / 100).toFixed(2),
        "Recorded " + (a.paidAt || a.updatedAt).toISOString(),
        "Manual payment recorded at reception",
      ].join("\n"),
    );
};

exports.assign = async (req, res) => {
  const { Appointment, Counter, active } = scope(req);
  const date = now().date,
    doctor = req.body?.doctor;
  if (!mongoose.isObjectIdOrHexString(doctor)) fail(400, "Choose a doctor.");
  const last = await Appointment.findOne({ date })
    .sort("-queueNumber")
    .select("queueNumber");
  await Counter.updateOne(
    { _id: date },
    { $max: { value: last?.queueNumber || 0 } },
    { upsert: true },
  );
  await mongoose.connection.transaction(async (session) => {
    await Counter.updateOne(
      { _id: date },
      { $inc: { assignmentRevision: 1 } },
      { session },
    );
    const provider = await User.findOne({ _id: doctor, ...active }).session(
      session,
    );
    if (
      !provider ||
      !available(provider, date) ||
      (await Appointment.countDocuments({
        doctor,
        date,
        status: { $ne: "cancelled" },
      }).session(session)) >= provider.capacity
    )
      fail(409, "Doctor unavailable or full.");
    const result = await Appointment.updateOne(
      { _id: req.params.id, date, doctor: null, status: live },
      { $set: { doctor } },
      { session },
    );
    if (!result.modifiedCount)
      fail(409, "Visit is already assigned or unavailable.");
  });
  bus.emit("change");
  await audit("Visit assigned", "receptionist", req.params.id);
  res.sendStatus(204);
};
