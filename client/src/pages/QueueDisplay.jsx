import { useAuth } from "../context/AuthContext";
import { Live, useLive, today } from "../components/Live";
import "../styles/queue-display.css";
export default function QueueDisplay() {
  const { user } = useAuth();
  const state = useLive(
    "/appointments/queue/" + (user?.demo ? "demo" : "public") + "/" + today(),
  );
  const rows = state.error ? [] : state.data || [],
    waiting = rows.filter((a) => a.status === "waiting"),
    current = rows.filter((a) => a.status === "in-progress");
  return (
    <main className="qd-page">
      <header className="qd-header">
        <h1 className="qd-title">ClinicQ {user?.demo ? "· Demo" : ""}</h1>
        <Live state={state} />
      </header>
      <div className="qd-main">
        <section className="qd-now">
          <span className="qd-now-label">Now serving</span>
          <div className="qd-now-number">
            {current.map((a) => "#" + a.queueNumber).join(" · ") || "—"}
          </div>
        </section>
        <section className="qd-next">
          <span className="qd-next-label">Next in queue</span>
          <div className="qd-next-number">
            {waiting.length ? "#" + waiting[0].queueNumber : "—"}
          </div>
        </section>
      </div>
      <section className="qd-upcoming">
        <h2 className="qd-upcoming-title">Waiting</h2>
        <div className="qd-upcoming-grid">
          {waiting.slice(1, 13).map((a) => (
            <span className="qd-upcoming-item" key={a.queueNumber}>
              #{a.queueNumber}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
