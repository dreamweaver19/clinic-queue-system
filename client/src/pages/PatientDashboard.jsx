
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import API from "../api/api";
import StatusBadge from "../components/StatusBadge";
import Sidebar from "../components/Sidebar";
import { FaCalendarCheck, FaUsers } from "react-icons/fa";

function PatientDashboard() {

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const isAppointmentsPage = location.pathname === "/appointments";

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await API.get("/appointments/my");
      setAppointments(res.data);
    } catch (err) {
      alert("Failed to load appointments");
    } finally {
      setLoading(false);
    }
  };

  const bookAppointment = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10);

      await API.post("/appointments/book", {
        date: today
      });

      alert("Appointment booked successfully!");
      fetchAppointments();

    } catch (err) {
      alert("Failed to book appointment");
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await API.delete(`/appointments/cancel/${id}`);
      alert("Appointment cancelled");
      fetchAppointments();
    } catch (err) {
      alert("Failed to cancel appointment");
    }
  };

  const totalAppointments = appointments.length;
  const waiting = appointments.filter(a => a.status === "waiting").length;
  const completed = appointments.filter(a => a.status === "completed").length;

  return (
    <>
      <Sidebar />

      <div style={{ marginLeft: "220px", padding: "20px" }}>

        <h2>Patient Dashboard</h2>
        <p style={{ color: "#555" }}>Logged in as Patient</p>

        {/* Dashboard Summary */}
        {!isAppointmentsPage && (
          <div
            style={{
              display: "flex",
              gap: "20px",
              marginBottom: "20px"
            }}
          >
            <div style={{ background: "#e3f2fd", padding: "10px", borderRadius: "6px" }}>
              <b>Total Appointments</b>
              <p>{totalAppointments}</p>
            </div>

            <div style={{ background: "#fff3e0", padding: "10px", borderRadius: "6px" }}>
              <b>Waiting</b>
              <p>{waiting}</p>
            </div>

            <div style={{ background: "#e8f5e9", padding: "10px", borderRadius: "6px" }}>
              <b>Completed</b>
              <p>{completed}</p>
            </div>
          </div>
        )}

        {/* Book Appointment Button */}
        {!isAppointmentsPage && (
          <button
            onClick={bookAppointment}
            style={{
              background: "#1976d2",
              color: "white",
              padding: "8px 14px",
              border: "none",
              borderRadius: "6px",
              marginBottom: "15px",
              cursor: "pointer"
            }}
          >
            Book Appointment
          </button>
        )}

        <h3>My Appointments</h3>

        {loading && <p>Loading appointments...</p>}

        {!loading && appointments.length === 0 && (
          <p>No appointments booked yet.</p>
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
              borderLeft: "5px solid #1976d2"
            }}
          >
            <p>
              <FaCalendarCheck /> <b>Date:</b> {a.date}
            </p>

            <p>
              <FaUsers /> <b>Queue:</b> #{a.queueNumber}
            </p>

            <p>
              <b>Patients Ahead:</b> {a.queueNumber - 1}
            </p>

            <StatusBadge status={a.status} />

            <button
              onClick={() => cancelAppointment(a._id)}
              style={{
                marginTop: "10px",
                background: "#e53935",
                color: "white",
                border: "none",
                padding: "6px 10px",
                borderRadius: "5px",
                cursor: "pointer"
              }}
            >
              Cancel Appointment
            </button>

          </div>
        ))}

      </div>
    </>
  );
}

export default PatientDashboard;

