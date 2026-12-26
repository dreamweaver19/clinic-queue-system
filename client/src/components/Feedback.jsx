import { useState } from "react";
import { FiMessageCircle } from "react-icons/fi";
import Modal from "./Modal";
import Button from "./Button";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
export default function Feedback() {
  const [open, setOpen] = useState(false),
    [rating, setRating] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { showToast } = useToast();
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await API.post("/users/feedback", {
        rating,
        topic: new FormData(e.currentTarget).get("topic"),
      });
      setOpen(false);
      showToast("Thanks for your feedback.", "success");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to send. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="topbar-icon-btn"
        type="button"
        aria-label="Give feedback"
        title="Give feedback"
        onClick={() => setOpen(true)}
      >
        <FiMessageCircle size={18} />
      </button>
      <Modal
        isOpen={open}
        title="How was your experience?"
        onClose={() => setOpen(false)}
      >
        <form className="pass-box" onSubmit={submit}>
          <div className="rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={rating === n}
                onClick={() => setRating(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <small>1 · Difficult &nbsp; – &nbsp; 5 · Easy</small>
          <label>
            What are you rating?
            <select name="topic">
              {["Booking", "Check-in", "Queue", "Navigation", "Other"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          <p>
            Optional · One rating per sign-in. We keep the score and topic with
            your role and session for 90 days.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button disabled={!rating} loading={busy}>
            Send rating
          </Button>
        </form>
      </Modal>
    </>
  );
}
