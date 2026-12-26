const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return !this.walkIn;
      },
    },
    walkIn: { type: String, trim: true, maxlength: 100 },
    checkedInAt: Date,
    passHash: { type: String, select: false, index: true, sparse: true },
    passExpires: { type: Date, select: false },
    paidAt: Date,
    startedAt: Date,
    completedAt: Date,
    feePaise: Number,
    notify: Boolean,
    confirmationSent: Date,
    reminderSent: Date,
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    date: {
      type: String, // YYYY-MM-DD format
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    queueNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    feesAmount: {
      type: Number,
      default: 0,
      min: [0, "Fees cannot be negative"],
    },
    isEmergency: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["waiting", "in-progress", "completed", "cancelled"],
      default: "waiting",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
  },
  { timestamps: true },
);

appointmentSchema.index({ date: 1, queueNumber: 1 });
appointmentSchema.index({ patient: 1, date: 1 });
appointmentSchema.index({ doctor: 1, date: 1 });
appointmentSchema.index({ doctor: 1, status: 1, completedAt: -1 });
appointmentSchema.index({ date: 1, status: 1 });

// Older visits may have no assigned doctor. They join the unique index on assignment.
appointmentSchema.index(
  { date: 1, queueNumber: 1 },
  {
    name: "unique_ticket",
    unique: true,
    partialFilterExpression: { doctor: { $type: "objectId" } },
  },
);
appointmentSchema.index(
  { date: 1, patient: 1 },
  {
    unique: true,
    partialFilterExpression: {
      patient: { $type: "objectId" },
      status: { $in: ["waiting", "in-progress"] },
      doctor: { $type: "objectId" },
    },
  },
);
appointmentSchema.index(
  { doctor: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: {
      doctor: { $type: "objectId" },
      status: "in-progress",
    },
  },
);
module.exports = mongoose.model("Appointment", appointmentSchema);
