import { useEffect, useState, useCallback } from "react";
import API from "../api/api";

function QueueDisplay() {
  const [appointments, setAppointments] = useState([]);
  const today = new Date().toISOString().slice(0, 10);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await API.get(`/doctor/queue/${today}`);
      setAppointments(res.data);
    } catch (err) {
      console.log("Failed to load queue");
    }
  }, [today]);

  useEffect(() => {
    fetchQueue();

    const interval = setInterval(fetchQueue, 5000);

    return () => clearInterval(interval);
  }, [fetchQueue]);

  const current = appointments.find(a => a.status === "in-progress");
  const next = appointments.find(a => a.status === "waiting");

  const upcoming = appointments
    .filter(a => a.status === "waiting")
    .slice(1, 5);

  return (
    <div
      style={{
        textAlign: "center",
        padding: "40px",
        fontFamily: "Arial"
      }}
    >
      <h1>Clinic Queue Display</h1>

      <div style={{ marginTop: "40px" }}>
        <h2>Now Serving</h2>
        <h1 style={{ color: "green" }}>
          {current ? `#${current.queueNumber}` : "-"}
        </h1>
      </div>

      <div style={{ marginTop: "30px" }}>
        <h3>Next Patient</h3>
        <h2>
          {next ? `#${next.queueNumber}` : "-"}
        </h2>
      </div>

      <div style={{ marginTop: "40px" }}>
        <h3>Upcoming Queue</h3>

        {upcoming.map((a) => (
          <p key={a._id} style={{ fontSize: "20px" }}>
            #{a.queueNumber}
          </p>
        ))}
      </div>
    </div>
  );
}

export default QueueDisplay;