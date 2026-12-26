import { useState } from "react";
const labels = {
  visits: "Visits",
  completed: "Completed",
  arrivals: "Check-ins",
  fees: "Fees",
  signins: "Sign-ins",
  votes: "Ratings",
};
const dayLabel = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
export default function Trends({ report }) {
  const [source, setSource] = useState("clinic"),
    [metric, setMetric] = useState("visits"),
    [span, setSpan] = useState(7),
    [selected, select] = useState(null);
  const { days, topics } = report[source];
  const period = days.slice(-span);
  const total = (k) => period.reduce((n, d) => n + (d[k] || 0), 0);
  const peak = Math.max(...period.map((d) => d[metric] || 0), 1);
  const format = (n) =>
    metric === "fees"
      ? "₹" + (n / 100).toLocaleString("en-IN")
      : n.toLocaleString("en-IN");
  const focus = period.find((d) => d.date === selected) || period.at(-1);
  return (
    <section className="insights">
      <div className="insight-controls">
        <h2>Activity</h2>
        <select
          aria-label="Data source"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setMetric(e.target.value === "demo" ? "signins" : "visits");
          }}
        >
          <option value="clinic">Clinic</option>
          <option value="demo">Shared demo</option>
        </select>
        <select
          aria-label="Metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
        >
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Date range"
          value={span}
          onChange={(e) => setSpan(Number(e.target.value))}
        >
          <option value="7">7 days</option>
          <option value="30">30 days</option>
        </select>
      </div>
      <div className="trend-summary">
        <b>
          {format(total(metric))} <small>{labels[metric].toLowerCase()}</small>
        </b>
        <span aria-live="polite">
          {dayLabel(focus.date)} · {format(focus[metric] || 0)}
        </span>
      </div>
      <div className="trend-bars">
        {period.map((d) => {
          const label = dayLabel(d.date) + " · " + format(d[metric] || 0);
          return (
            <button
              type="button"
              key={d.date}
              title={label}
              aria-label={label}
              aria-pressed={focus === d}
              onClick={() => select(d.date)}
              onFocus={() => select(d.date)}
              onMouseEnter={() => select(d.date)}
            >
              <span
                style={{
                  height: Math.max(2, (100 * (d[metric] || 0)) / peak) + "%",
                }}
              />
            </button>
          );
        })}
      </div>
      <div className="trend-summary">
        <small>{dayLabel(period[0].date)}</small>
        <small>Today · IST</small>
      </div>
      <p>
        {total("signins")} sign-ins ·{" "}
        {total("votes")
          ? (total("score") / total("votes")).toFixed(1) +
            "/5 from " +
            total("votes") +
            " ratings"
          : "No ratings yet"}
      </p>
      {source === "demo" && (
        <p>
          Practice visits reset daily. Sign-ins and ratings remain in the
          report.
        </p>
      )}
      {topics.length > 0 && (
        <details>
          <summary>Feedback by topic · 30 days</summary>
          {topics.map((t) => (
            <p key={t._id}>
              {t._id} · {t.average.toFixed(1)}/5 ({t.votes})
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
