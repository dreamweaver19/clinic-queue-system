const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const {
  getQueue,
  collectFees,
  markEmergency,
} = require("../controllers/receptionistController");

router.get("/queue/:date", protect, authorize("receptionist"), getQueue);
router.put("/collect/:id", protect, authorize("receptionist"), collectFees);
router.put("/emergency/:id", protect, authorize("receptionist"), markEmergency);

module.exports = router;
