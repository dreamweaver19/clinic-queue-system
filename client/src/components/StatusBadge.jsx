import "../styles/status-badge.css";

const statusConfig = {
  waiting: { label: "Waiting", className: "badge-warning" },
  "in-progress": { label: "In Progress", className: "badge-info" },
  completed: { label: "Completed", className: "badge-success" },
  cancelled: { label: "Cancelled", className: "badge-neutral" },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || { label: status, className: "badge-neutral" };

  return (
    <span className={`status-badge ${config.className}`}>
      {config.className === "badge-info" && <span className="badge-pulse" />}
      {config.label}
    </span>
  );
}

export default StatusBadge;
