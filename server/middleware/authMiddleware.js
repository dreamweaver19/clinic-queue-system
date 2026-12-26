const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const token = req.headers.cookie
    ?.split("; ")
    .find((v) => v.startsWith("clinic_session="))
    ?.slice("clinic_session=".length);
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.usageId = decoded.jti;
      req.user = await User.findById(decoded.id);

      if (!req.user || decoded.version !== req.user.sessionVersion) {
        return res.status(401).json({ message: "User no longer exists" });
      }

      if (
        req.user.role !== "patient" &&
        (req.user.staffStatus !== "active" ||
          req.user.sessionVersion !== decoded.version ||
          req.user.role !== decoded.role)
      ) {
        return res
          .status(401)
          .json({ message: "Staff session expired. Sign in again." });
      }
      next();
    } catch (error) {
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  } else {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};

module.exports = protect;
