const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const c = require("../controllers/appointmentController");
router.get("/queue/public/:date", c.getPublicQueue);
router.get(
  "/queue/demo/:date",
  protect,
  (req, res, next) => (req.user.demo ? next() : res.sendStatus(403)),
  c.getPublicQueue,
);
router.use(protect, role("patient", "receptionist"));
router.use((req, res, next) => {
  const { available, now } = require("../services/clinic");
  const { date, time } = now();
  if (
    req.user.role === "receptionist" &&
    req.method !== "GET" &&
    (!available(req.user, date) || time < req.user.shiftStart)
  )
    return res.status(403).json({ message: "Outside your reception shift." });
  next();
});
const checkin = require("../controllers/checkin");
const limit = require("express-rate-limit")({ windowMs: 60000, max: 60 });
router.post("/pass/:id", role("patient"), limit, checkin.issue);
router.post("/check-in", role("receptionist"), limit, checkin.redeem);
router.get("/options", c.options);
router.get("/receipt/:id", c.receipt);
router.put("/assign/:id", role("receptionist"), c.assign);
router.post("/walk-in", role("receptionist"), c.bookAppointment);
router.use(role("patient"));
router.post("/book", c.bookAppointment);
router.get("/my", c.getMyAppointments);
router.delete("/cancel/:id", c.cancelAppointment);
module.exports = router;
