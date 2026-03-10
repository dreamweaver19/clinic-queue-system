import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import StatusBadge from "../components/StatusBadge";
import Sidebar from "../components/Sidebar";

function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const today = new Date().toISOString().slice(0, 10);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await API.get(`/doctor/queue/${today}`);
      setAppointments(res.data);
    } catch (err) {
      alert("Failed to load queue");
    }
  }, [today]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const startAppointment = async (id) => {
    try {
      await API.put(`/doctor/start/${id}`);
      fetchQueue();
    } catch {
      alert("Failed to start appointment");
    }
  };

  const completeAppointment = async (id) => {
    try {
      await API.put(`/doctor/complete/${id}`);
      fetchQueue();
    } catch {
      alert("Failed to complete appointment");
    }
  };

  const current = appointments.find(a => a.status === "in-progress");
  const next = appointments.find(a => a.status === "waiting");

  return (
    <>
      <Sidebar />

      <div style={{ marginLeft: "220px", padding: "20px" }}>
        <h2>Doctor Dashboard</h2>
        <p style={{ color: "#555" }}>Logged in as Doctor</p>

        <div
          style={{
            display: "flex",
            gap: "20px",
            marginBottom: "20px"
          }}
        >
          <div style={{ background: "#e3f2fd", padding: "15px", borderRadius: "8px" }}>
            <h3>Now Serving</h3>
            <p>{current ? `Queue #${current.queueNumber}` : "None"}</p>
          </div>

          <div style={{ background: "#fff3e0", padding: "15px", borderRadius: "8px" }}>
            <h3>Next</h3>
            <p>{next ? `Queue #${next.queueNumber}` : "None"}</p>
          </div>
        </div>

        <h4>Queue for {today}</h4>

        {appointments.length === 0 && (
          <p>No appointments for today.</p>
        )}

        {appointments.map((a) => (
          <div
            key={a._id}
            style={{
              background: "white",
              borderRadius: "8px",
              padding: "15px",
              marginBottom: "12px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
              borderLeft:
                a.status === "in-progress"
                  ? "6px solid green"
                  : a.status === "completed"
                  ? "6px solid gray"
                  : "6px solid orange",
            }}
          >
            <p><b>Patient:</b> {a.patient?.name}</p>
            <p><b>Queue:</b> #{a.queueNumber}</p>

            <StatusBadge status={a.status} />

            {a.status === "waiting" && (
              <button
                onClick={() => startAppointment(a._id)}
                style={{
                  marginTop: "10px",
                  marginRight: "10px",
                  background: "#1976d2",
                  color: "white",
                  border: "none",
                  padding: "6px 10px",
                  borderRadius: "5px",
                  cursor: "pointer"
                }}
              >
                Start
              </button>
            )}

            {a.status === "in-progress" && (
              <button
                onClick={() => completeAppointment(a._id)}
                style={{
                  marginTop: "10px",
                  background: "#4caf50",
                  color: "white",
                  border: "none",
                  padding: "6px 10px",
                  borderRadius: "5px",
                  cursor: "pointer"
                }}
              >
                Complete
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default DoctorDashboard;