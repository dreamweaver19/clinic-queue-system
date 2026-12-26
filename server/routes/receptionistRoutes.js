const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const {
  getQueue,
  collectFees,
  markEmergency,
} = require("../controllers/receptionistController");

router.use(protect, authorize("receptionist"), (req, res, next) => {
  const { available, now } = require("../services/clinic");
  const { date, time } = now();
  if (
    req.method !== "GET" &&
    (!available(req.user, date) || time < req.user.shiftStart)
  )
    return res.status(403).json({ message: "Outside your reception shift." });
  next();
});
router.get("/queue/:date", getQueue);
router.put("/collect/:id", collectFees);
router.put("/emergency/:id", markEmergency);

module.exports = router;
