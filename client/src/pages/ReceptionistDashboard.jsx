import { Live, useLive, Receipt, today } from "../components/Live";
import { ReceptionScan } from "../components/CheckIn";
import Booking from "../components/Booking";
import { useState } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import StatsCard from "../components/StatsCard";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import Button from "../components/Button";
import {
  FiUsers,
  FiDollarSign,
  FiAlertTriangle,
  FiClock,
} from "react-icons/fi";
import "../styles/dashboard-common.css";

function ReceptionistDashboard() {
  const [walk, setWalk] = useState(false);
  const [feeModal, setFeeModal] = useState(null); // appointment object
  const [feeAmount, setFeeAmount] = useState("");
  const [feeLoading, setFeeLoading] = useState(false);

  const { showToast } = useToast();

  const live = useLive("/receptionist/queue/" + today());
  const appointments = live.data || [];
  const loading = !live.data && !live.error;

  const collectFees = async () => {
    const amount = Number(feeAmount);
    if (!amount || amount <= 0) {
      showToast("Enter a valid amount", "warning");
      return;
    }

    setFeeLoading(true);
    try {
      await API.put(`/receptionist/collect/${feeModal._id}`, {
        feesAmount: amount,
      });
      showToast("Payment recorded", "success");
      setFeeModal(null);
      setFeeAmount("");
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Could not record the payment. Please try again.",
        "error",
      );
    } finally {
      setFeeLoading(false);
    }
  };

  const markEmergency = async (id) => {
    try {
      await API.put(`/receptionist/emergency/${id}`);
      showToast("Marked as emergency", "success");
    } catch {
      showToast("Could not update the priority. Please try again.", "error");
    }
  };

  const totalFees = appointments
    .filter((a) => a.paymentStatus === "paid")
    .reduce((sum, a) => sum + (a.feesAmount || 0), 0);
  const pendingPayments = appointments.filter(
    (a) => a.paymentStatus === "pending",
  ).length;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading queue...</p>
      </div>
    );
  }

  return (
    <section className="dashboard-page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reception Dashboard</h1>
          <p className="page-subtitle">
            Check in walk-ins and record payments.
          </p>
        </div>
      </div>

      <div className="arrival-actions">
        <Button onClick={() => setWalk(true)}>Register walk-in</Button>
        <ReceptionScan />
      </div>
      {walk && (
        <Booking
          walk
          assign={typeof walk === "string" ? walk : null}
          onClose={(msg) => {
            setWalk(false);
            if (msg) showToast(msg, "success");
          }}
        />
      )}
      <Live state={live} />
      <div className="stats-row">
        <StatsCard
          icon={<FiUsers />}
          label="Total Queue"
          value={appointments.length}
          color="primary"
        />
        <StatsCard
          icon={<FiDollarSign />}
          label="Collected"
          value={`₹${totalFees}`}
          color="success"
          delay={100}
        />
        <StatsCard
          icon={<FiClock />}
          label="Pending"
          value={pendingPayments}
          color="warning"
          delay={200}
        />
      </div>

      <h2 className="section-title">Today's Queue</h2>

      {appointments.length === 0 ? (
        <EmptyState
          icon={<FiUsers />}
          title="No patients in queue"
          description="New appointments and walk-ins will appear here."
        />
      ) : (
        <div className="card-list">
          {appointments.map((a, i) => (
            <div
              key={a._id}
              className="appointment-card"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="card-left">
                <div className="queue-number">#{a.queueNumber}</div>
              </div>
              <div className="card-body">
                <strong>{a.doctor?.name || "Unassigned"}</strong>
                <div className="card-row">
                  <span className="card-label">Patient</span>
                  <span className="card-value">
                    {a.patient?.name || a.walkIn || "Visitor"}
                  </span>
                </div>
                <div className="card-row">
                  <span className="card-label">Status</span>
                  <StatusBadge status={a.status} />
                </div>
                {a.checkedInAt && <span className="arrived">Checked in</span>}
                {a.isEmergency && (
                  <div className="card-row">
                    <span className="emergency-badge">
                      <span className="emergency-pulse" />
                      EMERGENCY
                    </span>
                  </div>
                )}
                <div className="card-row">
                  <span className="card-label">Payment</span>
                  <span
                    className={
                      a.paymentStatus === "paid" ? "fee-paid" : "fee-pending"
                    }
                  >
                    {a.paymentStatus === "paid"
                      ? `₹${a.feesAmount}`
                      : "Not Paid"}
                  </span>
                </div>
              </div>
              <div
                className="card-actions"
                style={{ display: "flex", gap: "8px" }}
              >
                {!a.doctor && a.status !== "completed" && (
                  <Button size="sm" onClick={() => setWalk(a._id)}>
                    Assign doctor
                  </Button>
                )}
                {a.paymentStatus === "paid" && <Receipt id={a._id} />}
                {a.paymentStatus !== "paid" && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => {
                      setFeeModal(a);
                      setFeeAmount("");
                    }}
                    icon={<FiDollarSign />}
                  >
                    Collect Fee
                  </Button>
                )}
                {!a.isEmergency && a.status === "waiting" && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => markEmergency(a._id)}
                    icon={<FiAlertTriangle />}
                  >
                    Emergency
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!feeModal}
        onClose={() => setFeeModal(null)}
        title="Collect Fees"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFeeModal(null)}>
              Cancel
            </Button>
            <Button
              variant="success"
              onClick={collectFees}
              loading={feeLoading}
            >
              Collect ₹{feeAmount || "0"}
            </Button>
          </>
        }
      >
        {feeModal && (
          <>
            <p
              style={{
                marginBottom: "var(--space-4)",
                color: "var(--text-secondary)",
              }}
            >
              Collecting fees for{" "}
              <strong>{feeModal.patient?.name || feeModal.walkIn}</strong> —
              Queue #{feeModal.queueNumber}
            </p>
            <div className="modal-field">
              <label className="modal-label">Fee Amount (₹)</label>
              <input
                type="number"
                className="modal-input"
                placeholder="Enter amount"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                aria-label="Fee amount"
                min="0.01"
                step="0.01"
                autoFocus
              />
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}

export default ReceptionistDashboard;
