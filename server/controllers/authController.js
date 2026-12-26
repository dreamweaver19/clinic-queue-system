const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};
    if (role !== undefined && role !== "patient") {
      return res
        .status(403)
        .json({ message: "Only patients can register publicly" });
    }

    if (
      ![name, email, password].every(
        (x) => typeof x === "string" && x.trim(),
      ) ||
      name.trim().length < 2 ||
      name.length > 100 ||
      email.length > 254 ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      Buffer.byteLength(password) > 72
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    if (email.trim().toLowerCase().endsWith("@clinicq.example"))
      return res.status(400).json({ message: "Reserved demo address." });
    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
    });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: "patient",
    });

    res.status(201).json({ message: "Account created" });
  } catch (error) {
    console.error("Registration error:", error.name);
    res.status(500).json({ message: "Server error during registration" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email ||
      !password
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    return await startSession(user, res);
  } catch (error) {
    console.error("Login error:", error.name);
    res.status(500).json({ message: "Server error during login" });
  }
};

async function startSession(user, res) {
  if (user.role !== "patient" && user.staffStatus !== "active") {
    return res.status(403).json({
      message: "Staff access is inactive. Contact the clinic owner.",
    });
  }

  const usageId = await require("../services/insights").record(user);
  const token = jwt.sign(
    { id: user._id, role: user.role, version: user.sessionVersion },
    process.env.JWT_SECRET,
    { expiresIn: "1h", jwtid: usageId },
  );

  res.cookie("clinic_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 3600000,
    path: "/api",
  });
  await require("../services/clinic").audit("Signed in", user.role, user.id);
  res.json({
    message: "Signed in",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      demo: user.demo,
      days: user.days,
      shiftStart: user.shiftStart,
      shiftEnd: user.shiftEnd,
      role: user.role,
    },
  });
}

// Match both the role and the demo flag so a reassigned address cannot grant staff access.
const demos = new Map([
  ["patient", "patient@clinicq.example"],
  ["doctor", "doctor@clinicq.example"],
  ["receptionist", "reception@clinicq.example"],
]);
exports.demo = async (req, res) => {
  const role = req.body?.role;
  const email = demos.get(role);
  if (!email) return res.status(400).json({ message: "Choose a demo role." });
  const user = await User.findOne({ email, role, demo: true });
  if (!user)
    return res
      .status(404)
      .json({ message: "This demo account is unavailable." });
  return startSession(user, res);
};
