const Appointment = require("../models/Appointment");

// Book a new appointment
exports.bookAppointment = async (req, res) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ message: "Date is required" });
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
    }

    // Check for duplicate booking (same patient, same date)
    const existing = await Appointment.findOne({
      patient: req.user._id,
      date,
      status: { $nin: ["cancelled", "completed"] },
    });

    if (existing) {
      return res.status(400).json({ message: "You already have an active appointment for this date" });
    }

    // Get queue number atomically
    const count = await Appointment.countDocuments({
      date,
      status: { $ne: "cancelled" },
    });

    const appointment = await Appointment.create({
      patient: req.user._id,
      date,
      queueNumber: count + 1,
    });

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    console.error("Book appointment error:", error.name);
    res.status(500).json({ message: "Failed to book appointment" });
  }
};

// Get logged-in user's appointments
exports.getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patient: req.user._id,
    })
      .populate("doctor", "name email")
      .sort("-createdAt");

    res.json(appointments);
  } catch (error) {
    console.error("Get appointments error:", error.name);
    res.status(500).json({ message: "Failed to load appointments" });
  }
};

// Cancel an appointment (soft delete — sets status to cancelled)
exports.cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // Ownership check
    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to cancel this appointment" });
    }

    if (appointment.status !== "waiting") {
      return res.status(400).json({ message: "Only waiting appointments can be cancelled" });
    }

    const { date, queueNumber } = appointment;

    // Soft delete
    appointment.status = "cancelled";
    await appointment.save();

    // Atomically shift queue numbers for remaining appointments
    await Appointment.updateMany(
      {
        date,
        queueNumber: { $gt: queueNumber },
        status: { $nin: ["cancelled", "completed"] },
      },
      { $inc: { queueNumber: -1 } }
    );

    res.json({ message: "Appointment cancelled successfully" });
  } catch (error) {
    console.error("Cancel appointment error:", error.name);
    res.status(500).json({ message: "Failed to cancel appointment" });
  }
};

// Public queue for TV display (no auth required)
exports.getPublicQueue = async (req, res) => {
  try {
    const { date } = req.params;

    const appointments = await Appointment.find({
      date,
      status: { $in: ["waiting", "in-progress"] },
    })
      .populate("patient", "name")
      .sort({ isEmergency: -1, queueNumber: 1 });

    // Only return minimal info for privacy
    const queue = appointments.map((a) => ({
      _id: a._id,
      queueNumber: a.queueNumber,
      patientName: a.patient?.name?.split(" ")[0] || "Patient", // First name only
      status: a.status,
      isEmergency: a.isEmergency,
    }));

    res.json(queue);
  } catch (error) {
    console.error("Public queue error:", error.name);
    res.status(500).json({ message: "Failed to load queue" });
  }
};
