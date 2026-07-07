import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import "../styles/queue-display.css";

function QueueDisplay() {
  const [queue, setQueue] = useState([]);
  const today = new Date().toLocaleDateString("en-CA");

  const fetchQueue = useCallback(async () => {
    try {
      const res = await API.get(`/appointments/queue/public/${today}`);
      setQueue(res.data);
    } catch {
      console.error("Failed to load queue display");
    }
  }, [today]);

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(fetchQueue, 5000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  const current = queue.find((a) => a.status === "in-progress");
  const next = queue.find((a) => a.status === "waiting");
  const upcoming = queue.filter((a) => a.status === "waiting").slice(1, 7);

  const now = new Date();
  const timeString = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const dateString = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="qd-page">
      <header className="qd-header">
        <h1 className="qd-title">ClinicQ</h1>
        <div className="qd-time">
          <span className="qd-time-clock">{timeString}</span>
          <span className="qd-time-date">{dateString}</span>
        </div>
      </header>

      <div className="qd-main">
        <div className="qd-now">
          <span className="qd-now-label">Now Serving</span>
          <div className="qd-now-number">{current ? `#${current.queueNumber}` : "—"}</div>
          {current && <div className="qd-now-name">{current.patientName}</div>}
          <div className="qd-now-pulse" />
        </div>

        <div className="qd-next">
          <span className="qd-next-label">Next</span>
          <div className="qd-next-number">{next ? `#${next.queueNumber}` : "—"}</div>
          {next && <div className="qd-next-name">{next.patientName}</div>}
        </div>
      </div>

      {upcoming.length > 0 && (
        <div className="qd-upcoming">
          <h2 className="qd-upcoming-title">Upcoming</h2>
          <div className="qd-upcoming-grid">
            {upcoming.map((a) => (
              <div key={a._id} className={`qd-upcoming-item ${a.isEmergency ? "qd-emergency" : ""}`}>
                #{a.queueNumber}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default QueueDisplay;