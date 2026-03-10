import { useEffect, useState } from "react";
import API from "../api/api";
import Sidebar from "../components/Sidebar";
import StatusBadge from "../components/StatusBadge";

function ReceptionistDashboard() {
  // ✅ STATE
  const [appointments, setAppointments] = useState([]);
  const today = new Date().toISOString().slice(0, 10);

  // ✅ DERIVED VALUE (THIS WAS THE BUG FIX)
  const totalFees = appointments
    .filter((a) => a.feesPaid)
    .reduce((sum, a) => sum + a.feesAmount, 0);

  // ✅ EFFECT
  useEffect(() => {
    API.get(`/receptionist/queue/${today}`)
      .then((res) => setAppointments(res.data))
      .catch(() => alert("Failed to load queue"));
  }, [today]);

  // ✅ FUNCTION
  const collectFees = (id) => {
    const amount = Number(prompt("Enter fees amount (₹)"));

    if (!amount || amount <= 0) {
      alert("Invalid amount");
      return;
    }

    API.put(`/receptionist/collect/${id}`, { feesAmount: amount })
      .then(() => {
        alert("Fees collected successfully");
        window.location.reload();
      });
  };

  // ✅ JSX RETURN
  return (
    <>
      <Sidebar />

      <div style={{ marginLeft: "220px", padding: "20px" }}>
        <h2>Receptionist Dashboard</h2>
        <p style={{ color: "#555" }}>Logged in as Receptionist</p>

        {/* 🔵 DAILY SUMMARY */}
        <div
          style={{
            background: "#e3f2fd",
            padding: "15px",
            borderRadius: "8px",
            marginBottom: "20px",
          }}
        >
          <h3>Today’s Collection</h3>
          <p><b>Total Fees Collected:</b> ₹{totalFees}</p>
        </div>

        {/* 🔵 APPOINTMENT LIST */}
        {appointments.map((a) => (
          <div
            key={a._id}
            style={{
              background: "white",
              padding: "16px",
              marginBottom: "12px",
              borderRadius: "8px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <p><b>Patient:</b> {a.patient.name}</p>
              <p><b>Queue:</b> #{a.queueNumber}</p>
              <StatusBadge status={a.status} />
              <p><b>Fees:</b> {a.feesPaid ? `₹${a.feesAmount}` : "Not Paid"}</p>
            </div>

            {!a.feesPaid && (
              <button
                onClick={() => collectFees(a._id)}
                style={{
                  background: "#4caf50",
                  color: "white",
                  border: "none",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Collect Fees
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default ReceptionistDashboard;
