const Appointment = require("../models/Appointment");

// Get daily queue for a doctor
exports.getDailyQueue = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      date: req.params.date,
      status: { $ne: "cancelled" },
    })
      .populate("patient", "name email")
      .sort({ isEmergency: -1, queueNumber: 1 });

    res.json(appointments);
  } catch (error) {
    console.error("Get queue error:", error.name);
    res.status(500).json({ message: "Failed to load queue" });
  }
};

// Start consultation (only if payment is done)
exports.startConsultation = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (appointment.status !== "waiting") {
      return res.status(400).json({ message: "Appointment is not in waiting status" });
    }

    if (appointment.paymentStatus !== "paid") {
      return res.status(400).json({ message: "Patient has not paid the fees yet" });
    }

    appointment.status = "in-progress";
    await appointment.save();

    const populated = await appointment.populate("patient", "name email");

    res.json({
      message: "Consultation started",
      appointment: populated,
    });
  } catch (error) {
    console.error("Start consultation error:", error.name);
    res.status(500).json({ message: "Failed to start consultation" });
  }
};

// Complete consultation
exports.completeConsultation = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (appointment.status !== "in-progress") {
      return res.status(400).json({ message: "Appointment is not in progress" });
    }

    appointment.status = "completed";
    await appointment.save();

    res.json({
      message: "Consultation completed",
      appointment,
    });
  } catch (error) {
    console.error("Complete consultation error:", error.name);
    res.status(500).json({ message: "Failed to complete consultation" });
  }
};
