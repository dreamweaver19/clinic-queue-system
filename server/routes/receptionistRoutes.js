const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const Appointment = require("../models/Appointment");

// View today's queue
router.get("/queue/:date", protect, authorize("receptionist"), async (req, res) => {
  const appointments = await Appointment.find({ date: req.params.date })
    .populate("patient", "name email")
    .sort({ isEmergency: -1, queueNumber: 1 });


  res.json(appointments);
});

// Collect fees
router.put("/collect/:id", protect, authorize("receptionist"), async (req, res) => {
  const { feesAmount } = req.body;

  const appointment = await Appointment.findById(req.params.id);
  appointment.feesPaid = true;
  appointment.feesAmount = feesAmount;
  appointment.status = "in-progress";

  await appointment.save();

  res.json({ message: "Fees collected", appointment });
});
router.put("/emergency/:id", protect, authorize("receptionist"), async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  appointment.isEmergency = true;
  await appointment.save();

  res.json({ message: "Marked as emergency" });
});
router.put("/pay/:id", protect, authorize("receptionist"), async (req, res) => {

  const appointment = await Appointment.findById(req.params.id);

  appointment.paymentStatus = "paid";

  await appointment.save();

  res.json({ message: "Payment successful" });

});

module.exports = router;
