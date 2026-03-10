function StatusBadge({ status }) {
  const colors = {
    waiting: "#ff9800",
    "in-progress": "#2196f3",
    completed: "#4caf50",
  };

  return (
    <span
      style={{
        padding: "4px 8px",
        borderRadius: "6px",
        color: "white",
        background: colors[status] || "gray",
        fontSize: "12px",
      }}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
