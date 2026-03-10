const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    queueNumber: {
      type: Number,
      required: true,
    },
    feesPaid: {
      type: Boolean,
      default: false,
    },
    feesAmount: {
      type: Number,
      default: 0,
    },
    isEmergency: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["waiting", "in-progress", "completed"],
      default: "waiting",
    },
    paymentStatus: {
    type: String,
    enum: ["pending", "paid"],
    default: "pending"
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
