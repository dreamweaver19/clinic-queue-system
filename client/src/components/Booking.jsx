import { useState, useEffect } from "react";
import Modal from "./Modal";
import Button from "./Button";
import { today } from "./Live";
import API from "../api/api";
export default function Booking({ walk = false, assign, onClose }) {
  const [date, setDate] = useState(today),
    [options, set] = useState(null),
    [error, report] = useState(""),
    [busy, working] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    set(null);
    report("");
    if (date)
      API.get("/appointments/options", { params: { date }, signal: c.signal })
        .then((r) => set(r.data))
        .catch((e) => {
          if (!c.signal.aborted)
            report(e.response?.data?.message || "Unable to load availability.");
        });
    return () => c.abort();
  }, [date]);
  async function submit(e) {
    e.preventDefault();
    working(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (assign) {
        await API.put("/appointments/assign/" + assign, data);
        onClose("Doctor assigned");
        return;
      }
      const r = await API.post("/appointments/" + (walk ? "walk-in" : "book"), {
        ...data,
        date,
        notify: data.notify === "on",
      });
      onClose("Ticket #" + r.data.appointment.queueNumber + " booked");
    } catch (err) {
      report(err.response?.data?.message || "Booking failed.");
      working(false);
    }
  }
  return (
    <Modal
      isOpen
      title={
        assign
          ? "Assign doctor"
          : walk
            ? "Register walk-in"
            : "Book appointment"
      }
      onClose={() => !busy && onClose()}
    >
      <form className="visit-form" onSubmit={submit}>
        {assign ? null : walk ? (
          <label>
            Visitor name
            <input name="name" required minLength={2} maxLength={100} />
          </label>
        ) : (
          <label>
            Visit date · IST
            <input
              type="date"
              value={date}
              min={today()}
              required
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        )}
        <label>
          Doctor and shift
          <select name="doctor" required key={date}>
            <option value="">Choose a doctor</option>
            {options?.doctors.map((d) => (
              <option key={d.id} value={d.id} disabled={!d.remaining}>
                {d.name} · {d.start}–{d.end} · {d.remaining} places
              </option>
            ))}
          </select>
        </label>
        {options && !options.doctors.length && (
          <p>No doctor available on this date.</p>
        )}
        {!walk && options?.mailReady && (
          <label>
            <input type="checkbox" name="notify" /> Email me a confirmation and
            reminder
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <Button
          loading={busy}
          disabled={!options?.doctors.some((d) => d.remaining)}
          type="submit"
        >
          {assign ? "Assign doctor" : "Confirm booking"}
        </Button>
      </form>
    </Modal>
  );
}
