module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status =
    err.code === 11000
      ? 409
      : err.clientSafe
        ? err.status
        : ["CastError", "ValidationError"].includes(err.name) ||
            err.type === "entity.parse.failed"
          ? 400
          : err.status === 413
            ? 413
            : 500;
  console.error(req.id, status, err.name);
  res
    .status(status)
    .json({
      message: err.clientSafe
        ? err.message
        : status === 409
          ? "Already booked or in progress. Refresh the queue."
          : status < 500
            ? "Invalid request."
            : "Request failed. Please retry.",
      requestId: req.id,
    });
};
