const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Profile loaded",
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      demo: req.user.demo,
      days: req.user.days,
      shiftStart: req.user.shiftStart,
      shiftEnd: req.user.shiftEnd,
      role: req.user.role,
    },
  });
});

router.post("/feedback", protect, require("../services/insights").feedback);
module.exports = router;
