import { Live, useLive, Receipt, today } from "../components/Live";
import { PatientPass } from "../components/CheckIn";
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
  FiCalendar,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiPlus,
} from "react-icons/fi";
import "../styles/dashboard-common.css";

function PatientDashboard() {
  const [bookingModal, setBookingModal] = useState(false);
  const [cancelModal, setCancelModal] = useState(null);
  const { showToast } = useToast();

  const live = useLive("/appointments/my");
  const appointments = live.data || [];
  const loading = !live.data && !live.error;

  const cancelAppointment = async (id) => {
    try {
      await API.delete(`/appointments/cancel/${id}`);
      showToast("Appointment cancelled", "success");
      setCancelModal(null);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Could not cancel the appointment. Please try again.",
        "error",
      );
    }
  };

  const total = appointments.filter((a) => a.status !== "cancelled").length;
  const waiting = appointments.filter((a) => a.status === "waiting").length;
  const completed = appointments.filter((a) => a.status === "completed").length;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <section className="dashboard-page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Dashboard</h1>
          <p className="page-subtitle">
            Book a visit or check your place in line.
          </p>
        </div>
        <Button icon={<FiPlus />} onClick={() => setBookingModal(true)}>
          Book Appointment
        </Button>
      </div>

      <Live state={live} />
      <div className="stats-row">
        <StatsCard
          icon={<FiCalendar />}
          label="Total"
          value={total}
          color="primary"
          delay={0}
        />
        <StatsCard
          icon={<FiClock />}
          label="Waiting"
          value={waiting}
          color="warning"
          delay={100}
        />
        <StatsCard
          icon={<FiCheckCircle />}
          label="Completed"
          value={completed}
          color="success"
          delay={200}
        />
      </div>

      <h2 className="section-title">My Appointments</h2>

      {appointments.length === 0 ? (
        <EmptyState
          icon={<FiCalendar />}
          title="No appointments yet"
          description="Choose a doctor and a date for your first visit."
          action={
            <Button onClick={() => setBookingModal(true)} icon={<FiPlus />}>
              Book Now
            </Button>
          }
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
                <strong>{a.doctor?.name || "Clinic"}</strong>
                <div className="card-row">
                  <span className="card-label">Date</span>
                  <span className="card-value">{a.date}</span>
                </div>
                <div className="card-row">
                  <span className="card-label">Status</span>
                  <StatusBadge status={a.status} />
                </div>
                {a.status === "waiting" && (
                  <div className="card-row">
                    <span className="card-label">Ahead</span>
                    <span className="card-value">{a.ahead ?? "…"} waiting</span>
                  </div>
                )}
                {a.estimate && (
                  <div className="wait-time">
                    <b>
                      {a.estimate.minutes
                        ? "About " + a.estimate.minutes + " min"
                        : "Next in line"}
                    </b>
                    <small>
                      {a.estimate.samples < 3
                        ? "Based on a 10 min default"
                        : a.estimate.typical +
                          " min median · " +
                          a.estimate.samples +
                          " visits"}{" "}
                      · Priority can change
                    </small>
                  </div>
                )}
              </div>
              <div className="card-actions">
                {a.status === "waiting" && a.date === today() && (
                  <PatientPass visit={a} />
                )}
                {a.paymentStatus === "paid" ? <Receipt id={a._id} /> : null}
                {a.status === "waiting" && a.paymentStatus === "pending" && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelModal(a._id)}
                    icon={<FiXCircle />}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {bookingModal && (
        <Booking
          onClose={(msg) => {
            setBookingModal(false);
            if (msg) showToast(msg, "success");
          }}
        />
      )}
      <Modal
        isOpen={!!cancelModal}
        onClose={() => setCancelModal(null)}
        title="Cancel Appointment"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelModal(null)}>
              Keep It
            </Button>
            <Button
              variant="danger"
              onClick={() => cancelAppointment(cancelModal)}
            >
              Yes, Cancel
            </Button>
          </>
        }
      >
        <p>
          Are you sure you want to cancel this appointment? This action cannot
          be undone.
        </p>
      </Modal>
    </section>
  );
}

export default PatientDashboard;
