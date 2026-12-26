import { Live, useLive, Receipt, today } from "../components/Live";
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
  FiClock,
  FiCheckCircle,
  FiPlay,
  FiAlertCircle,
} from "react-icons/fi";
import "../styles/dashboard-common.css";

function DoctorDashboard() {
  const [selectedDate, setSelectedDate] = useState(today());
  const [confirmModal, setConfirmModal] = useState(null); // { id, action }
  const [actionLoading, setActionLoading] = useState(false);
  const { showToast } = useToast();

  const live = useLive("/doctor/queue/" + selectedDate);
  const appointments = live.data || [];
  const loading = !live.data && !live.error;

  const handleAction = async () => {
    if (!confirmModal) return;
    setActionLoading(true);
    try {
      const endpoint =
        confirmModal.action === "start"
          ? `/doctor/start/${confirmModal.id}`
          : `/doctor/complete/${confirmModal.id}`;
      await API.put(endpoint);
      showToast(
        confirmModal.action === "start"
          ? "Consultation started"
          : "Consultation completed",
        "success",
      );
      setConfirmModal(null);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Could not update the visit. Please try again.",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const current = appointments.find((a) => a.status === "in-progress");
  const waitingList = appointments.filter((a) => a.status === "waiting");
  const completedCount = appointments.filter(
    (a) => a.status === "completed",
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
          <h1 className="page-title">Doctor Dashboard</h1>
          <p className="page-subtitle">Select a date to see your patients.</p>
        </div>
        <input
          aria-label="Queue date"
          type="date"
          className="modal-input"
          style={{ maxWidth: 200 }}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      <Live state={live} />
      <div className="stats-row">
        <StatsCard
          icon={<FiUsers />}
          label="Total Patients"
          value={appointments.length}
          color="primary"
        />
        <StatsCard
          icon={<FiClock />}
          label="Waiting"
          value={waitingList.length}
          color="warning"
          delay={100}
        />
        <StatsCard
          icon={<FiCheckCircle />}
          label="Completed"
          value={completedCount}
          color="success"
          delay={200}
        />
      </div>

      {current && (
        <div className="now-serving">
          <span className="now-serving-label">Now Serving</span>
          <div className="now-serving-number">#{current.queueNumber}</div>
          <div className="now-serving-name">
            {current.patient?.name || current.walkIn}
          </div>
        </div>
      )}

      <h2 className="section-title">Patient Queue</h2>

      {appointments.length === 0 ? (
        <EmptyState
          icon={<FiUsers />}
          title="No appointments for this date"
          description="Choose another date to check your schedule."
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
                      ? `₹${a.feesAmount} Paid`
                      : "Pending"}
                  </span>
                </div>
              </div>
              <div className="card-actions">
                {!current &&
                  selectedDate === today() &&
                  a.status === "waiting" &&
                  a.paymentStatus === "paid" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setConfirmModal({ id: a._id, action: "start" })
                      }
                      icon={<FiPlay />}
                    >
                      Start
                    </Button>
                  )}
                {a.status === "waiting" && a.paymentStatus !== "paid" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled
                    icon={<FiAlertCircle />}
                  >
                    Awaiting Payment
                  </Button>
                )}
                {a.status === "in-progress" && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() =>
                      setConfirmModal({ id: a._id, action: "complete" })
                    }
                    icon={<FiCheckCircle />}
                  >
                    Complete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!confirmModal}
        onClose={() => setConfirmModal(null)}
        title={
          confirmModal?.action === "start"
            ? "Start Consultation"
            : "Complete Consultation"
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmModal(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmModal?.action === "start" ? "primary" : "success"}
              onClick={handleAction}
              loading={actionLoading}
            >
              {confirmModal?.action === "start" ? "Start Now" : "Mark Complete"}
            </Button>
          </>
        }
      >
        <p>
          {confirmModal?.action === "start"
            ? "Start consultation with this patient?"
            : "Mark this consultation as complete?"}
        </p>
      </Modal>
    </section>
  );
}

export default DoctorDashboard;
