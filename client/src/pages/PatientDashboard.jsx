import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import StatsCard from "../components/StatsCard";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import Button from "../components/Button";
import { FiCalendar, FiClock, FiCheckCircle, FiXCircle, FiPlus } from "react-icons/fi";
import "../styles/dashboard-common.css";

function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingModal, setBookingModal] = useState(false);
  const [cancelModal, setCancelModal] = useState(null);
  const [bookDate, setBookDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [bookLoading, setBookLoading] = useState(false);
  const { showToast } = useToast();

  const fetchAppointments = useCallback(async () => {
    try {
      const res = await API.get("/appointments/my");
      setAppointments(res.data);
    } catch {
      showToast("Failed to load appointments", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const bookAppointment = async () => {
    if (!bookDate) { showToast("Please select a date", "warning"); return; }
    setBookLoading(true);
    try {
      await API.post("/appointments/book", { date: bookDate });
      showToast("Appointment booked successfully!", "success");
      setBookingModal(false);
      fetchAppointments();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to book appointment", "error");
    } finally {
      setBookLoading(false);
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await API.delete(`/appointments/cancel/${id}`);
      showToast("Appointment cancelled", "success");
      setCancelModal(null);
      fetchAppointments();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to cancel", "error");
    }
  };

  const total = appointments.filter((a) => a.status !== "cancelled").length;
  const waiting = appointments.filter((a) => a.status === "waiting").length;
  const completed = appointments.filter((a) => a.status === "completed").length;

  if (loading) {
    return <div className="page-loading"><div className="spinner" /><p>Loading dashboard...</p></div>;
  }

  return (
    <section className="dashboard-page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Dashboard</h1>
          <p className="page-subtitle">Manage your appointments</p>
        </div>
        <Button icon={<FiPlus />} onClick={() => setBookingModal(true)}>Book Appointment</Button>
      </div>

      <div className="stats-row">
        <StatsCard icon={<FiCalendar />} label="Total" value={total} color="primary" delay={0} />
        <StatsCard icon={<FiClock />} label="Waiting" value={waiting} color="warning" delay={100} />
        <StatsCard icon={<FiCheckCircle />} label="Completed" value={completed} color="success" delay={200} />
      </div>

      <h2 className="section-title">My Appointments</h2>

      {appointments.length === 0 ? (
        <EmptyState icon={<FiCalendar />} title="No appointments yet" description="Book your first appointment to get started." action={<Button onClick={() => setBookingModal(true)} icon={<FiPlus />}>Book Now</Button>} />
      ) : (
        <div className="card-list">
          {appointments.map((a, i) => (
            <div key={a._id} className="appointment-card" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="card-left">
                <div className="queue-number">#{a.queueNumber}</div>
              </div>
              <div className="card-body">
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
                    <span className="card-value">{Math.max(0, a.queueNumber - 1)} patients</span>
                  </div>
                )}
              </div>
              <div className="card-actions">
                {a.status === "waiting" && (
                  <Button variant="danger" size="sm" onClick={() => setCancelModal(a._id)} icon={<FiXCircle />}>Cancel</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Book Modal */}
      <Modal isOpen={bookingModal} onClose={() => setBookingModal(false)} title="Book Appointment"
        footer={<><Button variant="secondary" onClick={() => setBookingModal(false)}>Cancel</Button><Button onClick={bookAppointment} loading={bookLoading}>Confirm Booking</Button></>}>
        <div className="modal-field">
          <label className="modal-label">Select Date</label>
          <input type="date" className="modal-input" value={bookDate} onChange={(e) => setBookDate(e.target.value)} min={new Date().toLocaleDateString("en-CA")} />
        </div>
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal isOpen={!!cancelModal} onClose={() => setCancelModal(null)} title="Cancel Appointment"
        footer={<><Button variant="secondary" onClick={() => setCancelModal(null)}>Keep It</Button><Button variant="danger" onClick={() => cancelAppointment(cancelModal)}>Yes, Cancel</Button></>}>
        <p>Are you sure you want to cancel this appointment? This action cannot be undone.</p>
      </Modal>
    </section>
  );
}

export default PatientDashboard;
