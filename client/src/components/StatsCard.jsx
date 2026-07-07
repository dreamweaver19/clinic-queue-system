import "../styles/stats-card.css";

function StatsCard({ icon, label, value, color = "primary", delay = 0 }) {
  return (
    <div className={`stats-card stats-card-${color}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="stats-card-icon">{icon}</div>
      <div className="stats-card-info">
        <span className="stats-card-value">{value}</span>
        <span className="stats-card-label">{label}</span>
      </div>
    </div>
  );
}

export default StatsCard;
