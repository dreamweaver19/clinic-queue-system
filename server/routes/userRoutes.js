const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Protected route accessed",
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

module.exports = router;
