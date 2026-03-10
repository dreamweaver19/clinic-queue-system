const Appointment = require("../models/Appointment");

// Book appointment
exports.bookAppointment = async (req, res) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ message: "Date required" });
    }

    // count today's appointments
    const count = await Appointment.countDocuments({ date });

    const appointment = await Appointment.create({
      patient: req.user._id,
      date,
      queueNumber: count + 1,
    });

    res.status(201).json({
      message: "Appointment booked",
      appointment,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
