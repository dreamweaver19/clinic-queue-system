const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { bookAppointment } = require("../controllers/appointmentController");
const Appointment = require("../models/Appointment");

router.post("/book", protect, bookAppointment);
router.get("/my", protect, async (req, res) => {
  const appointments = await Appointment.find({
    patient: req.user._id,
  }).sort("-createdAt");

  res.json(appointments);
});
router.delete("/cancel/:id", protect, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const date = appointment.date;
    const queueNumber = appointment.queueNumber;

    // delete appointment
    await appointment.deleteOne();

    // update queue numbers
    const remaining = await Appointment.find({
      date: date,
      queueNumber: { $gt: queueNumber }
    });

    for (let a of remaining) {
      a.queueNumber = a.queueNumber - 1;
      await a.save();
    }

    res.json({ message: "Appointment cancelled and queue updated" });

  } catch (err) {
    res.status(500).json({ message: "Error cancelling appointment" });
  }
});
module.exports = router;
