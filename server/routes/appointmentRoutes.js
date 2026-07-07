const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  getPublicQueue,
} = require("../controllers/appointmentController");

// Public route — no auth needed (for TV queue display)
router.get("/queue/public/:date", getPublicQueue);

// Protected routes
router.post("/book", protect, bookAppointment);
router.get("/my", protect, getMyAppointments);
router.delete("/cancel/:id", protect, cancelAppointment);

module.exports = router;
