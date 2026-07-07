const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const {
  getDailyQueue,
  startConsultation,
  completeConsultation,
} = require("../controllers/doctorController");

router.get("/queue/:date", protect, authorize("doctor"), getDailyQueue);
router.put("/start/:id", protect, authorize("doctor"), startConsultation);
router.put("/complete/:id", protect, authorize("doctor"), completeConsultation);

module.exports = router;
