
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const Appointment = require("../models/Appointment");


// Get today's queue
router.get("/queue/:date", protect, authorize("doctor"), async (req, res) => {
  try {

    const appointments = await Appointment.find({
      date: req.params.date
    })
      .populate("patient", "name email")
      .sort({ isEmergency: -1, queueNumber: 1 });

    res.json(appointments);

  } catch (err) {
    res.status(500).json({ message: "Failed to load queue" });
  }
});


// Start consultation (ONLY if payment is done)
router.put("/start/:id", protect, authorize("doctor"), async (req, res) => {

  try {

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // Payment check
    if (appointment.paymentStatus !== "paid") {
      return res.status(400).json({
        message: "Patient has not paid the fees yet"
      });
    }

    appointment.status = "in-progress";

    await appointment.save();

    res.json({
      message: "Consultation started",
      appointment
    });

  } catch (err) {
    res.status(500).json({ message: "Failed to start appointment" });
  }

});


// Complete consultation
router.put("/complete/:id", protect, authorize("doctor"), async (req, res) => {

  try {

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const date = appointment.date;
    const queueNumber = appointment.queueNumber;

    // mark completed
    appointment.status = "completed";

    await appointment.save();

    // shift queue numbers
    const remaining = await Appointment.find({
      date: date,
      queueNumber: { $gt: queueNumber },
      status: { $ne: "completed" }
    });

    for (let a of remaining) {
      a.queueNumber -= 1;
      await a.save();
    }

    res.json({
      message: "Appointment completed and queue updated"
    });

  } catch (err) {
    res.status(500).json({ message: "Failed to complete appointment" });
  }

});


module.exports = router;

