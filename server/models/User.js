const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    demo: { type: Boolean, default: false, immutable: true },
    days: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    shiftStart: { type: String, default: "00:00" },
    shiftEnd: { type: String, default: "23:59" },
    capacity: { type: Number, default: 30 },
    staffStatus: { type: String, enum: ["active", "disabled"] },
    sessionVersion: { type: Number, default: 0 },
    role: {
      type: String,
      enum: ["patient", "doctor", "receptionist"],
      default: "patient",
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

module.exports = mongoose.model("User", userSchema);
