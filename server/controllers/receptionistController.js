const Appointment = require("../models/Appointment");

// Get daily queue for receptionist
exports.getQueue = async (req, res) => {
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

// Collect fees from patient
exports.collectFees = async (req, res) => {
  try {
    const { feesAmount } = req.body;

    if (!feesAmount || feesAmount <= 0) {
      return res.status(400).json({ message: "Valid fee amount is required" });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (appointment.paymentStatus === "paid") {
      return res.status(400).json({ message: "Fees already collected" });
    }

    // Update payment fields (don't change consultation status)
    appointment.feesAmount = feesAmount;
    appointment.paymentStatus = "paid";
    await appointment.save();

    const populated = await appointment.populate("patient", "name email");

    res.json({ message: "Fees collected successfully", appointment: populated });
  } catch (error) {
    console.error("Collect fees error:", error.name);
    res.status(500).json({ message: "Failed to collect fees" });
  }
};

// Mark appointment as emergency
exports.markEmergency = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    appointment.isEmergency = true;
    await appointment.save();

    const populated = await appointment.populate("patient", "name email");

    res.json({ message: "Marked as emergency", appointment: populated });
  } catch (error) {
    console.error("Mark emergency error:", error.name);
    res.status(500).json({ message: "Failed to mark as emergency" });
  }
};
