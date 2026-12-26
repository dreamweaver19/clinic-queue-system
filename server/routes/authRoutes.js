const express = require("express");
const router = express.Router();
const { register, login, demo } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/demo", demo);

router.post("/logout", (req, res) =>
  res.clearCookie("clinic_session", { path: "/api" }).sendStatus(204),
);
module.exports = router;
