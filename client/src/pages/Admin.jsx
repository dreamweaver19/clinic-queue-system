import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiShield, FiPlus, FiLogOut, FiEdit2, FiUsers } from "react-icons/fi";
import axios from "axios";
import Trends from "../components/Trends";
import Button from "../components/Button";
import "../styles/admin.css";

const api = axios.create({
  baseURL:
    (import.meta.env.VITE_API_URL ||
      (import.meta.env.DEV ? "http://localhost:5000/api" : "/api")) + "/admin",
  headers: { "X-ClinicQ": "1" },
  timeout: 60000,
});
const blank = { name: "", email: "", role: "doctor", status: "active" };
const auth = (token) => ({ headers: { Authorization: "Bearer " + token } });

export default function Admin() {
  const [report, setReport] = useState(null),
    [pendingKey, setPendingKey] = useState(""),
    [role, setRole] = useState("doctor");
  const [session, setSession] = useState(null);
  const [staff, setStaff] = useState([]);
  const [edit, setEdit] = useState(null);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clear() {
    setSession(null);
    setReport(null);
    setPendingKey("");
    setStaff([]);
    setEdit(null);
    setFilter("");
    setNotice("");
    setError("");
  }
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      clear();
      setError("Your session expired. Sign in again.");
    }, 900000);
    return () => clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    if (!session) return;
    let active = true;
    const load = () =>
      api
        .get("/report", auth(session.token))
        .then((r) => {
          if (active) setReport(r.data);
        })
        .catch((e) => {
          if (active && e.response?.status === 401) clear();
        });
    load();
    const timer = setInterval(load, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session, staff]);
  async function enroll(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(
        "/mfa",
        { code: new FormData(e.currentTarget).get("otp") },
        auth(session.token),
      );
      if (data.pending) setPendingKey(data.pending);
      if (data.enabled) {
        setPendingKey("");
        setSession({ ...session, mfa: true });
        setNotice(
          "Authenticator enabled. Keep the saved authenticator entry for future sign-ins.",
        );
      }
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Could not enable authenticator.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!session) {
        const { data } = await api.post("/session", {
          key: form.get("key").trim(),
          code: form.get("code"),
        });
        const result = await api.get("/staff", auth(data.token));
        setStaff(result.data);
        setSession(data);
      } else {
        const body = Object.fromEntries(form);
        if (body.role) {
          body.days = form.getAll("days").map(Number);
          if (body.role === "doctor") body.capacity = Number(body.capacity);
        }
        const result = edit._id
          ? await api.put("/staff/" + edit._id, body, auth(session.token))
          : await api.post("/staff", body, auth(session.token));
        const member = result.data;
        setStaff((old) =>
          [...old.filter((x) => x._id !== member._id), member].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
        setEdit(null);
        setFilter("");
        setNotice(
          member.name +
            (edit._id
              ? " updated. Previous sessions revoked."
              : " added to the directory."),
        );
      }
    } catch (e) {
      if (e.response?.status === 401) clear();
      setError(
        e.response?.data?.message ||
          "Could not reach ClinicQ. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!session)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-logo">
            <FiShield size={28} />
          </div>
          <h1 className="auth-title">Clinic owner</h1>
          <p className="auth-subtitle">
            Manage access for doctors and receptionists
          </p>
          <form className="auth-form" onSubmit={submit}>
            <label className="owner-field">
              Private owner key
              <input
                type="password"
                name="key"
                autoComplete="current-password"
                required
              />
            </label>
            <label className="owner-field">
              Authenticator code (if enabled)
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </label>
            {error && (
              <p className="owner-error" role="alert">
                {error}
              </p>
            )}
            <button className="auth-btn" disabled={busy}>
              {busy ? "Signing in…" : "Open staff directory"}
            </button>
          </form>
          <p className="auth-footer">
            <Link to="/">Back to regular sign in</Link>
          </p>
        </section>
      </main>
    );

  function open(member) {
    setRole(member?.role || "doctor");
    setEdit(member);
    setError("");
    setNotice("");
  }
  const visible = staff.filter((person) =>
    [person.name, person.email, person.role, person.status].some((value) =>
      value.toLowerCase().includes(filter.toLowerCase().trim()),
    ),
  );
  const pending = edit?.status === "pending";
  return (
    <main className="owner">
      <header>
        <strong>
          <FiShield /> ClinicQ · Owner
        </strong>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          icon={<FiLogOut />}
          onClick={async () => {
            setBusy(true);
            try {
              await api.delete("/session", auth(session.token));
            } catch {
              /* Local credentials are discarded even if offline. */
            } finally {
              clear();
              setBusy(false);
            }
          }}
        >
          Sign out
        </Button>
      </header>
      <div className="owner-heading">
        <div>
          <h1>Staff directory</h1>
          <p>
            {staff.filter((s) => s.status === "active").length} active ·{" "}
            {staff.length} total · 15-minute owner session
          </p>
        </div>
        {!edit && (
          <Button icon={<FiPlus />} onClick={() => open(blank)}>
            Add staff
          </Button>
        )}
      </div>
      {!edit && report && (
        <section className="metrics">
          <div>
            Today's visits<b>{report.stats.visits || 0}</b>
          </div>
          <div>
            Completed<b>{report.stats.completed || 0}</b>
          </div>
          <div>
            Fees received<b>₹{((report.stats.paise || 0) / 100).toFixed(2)}</b>
          </div>
          <div>
            Same-day wait
            <b>
              {report.stats.wait == null
                ? "—"
                : Math.round(report.stats.wait / 60000) + " min"}
            </b>
          </div>
        </section>
      )}
      {!edit && report?.clinic && <Trends report={report} />}
      {!edit && error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {edit ? (
        <form className="owner-box" onSubmit={submit}>
          <h2>{edit._id ? "Manage account" : "New staff member"}</h2>
          {pending && (
            <p>
              Previously unverified account. Verify this person and set a new
              password before granting access.
            </p>
          )}
          <label className="owner-field">
            Full name
            <input
              name="name"
              defaultValue={edit.name}
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label className="owner-field">
            Email address
            <input
              type="email"
              name="email"
              defaultValue={edit.email}
              maxLength={254}
              required
            />
          </label>
          <label className="owner-field">
            Role
            <select
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
            </select>
          </label>
          {role && (
            <>
              {role === "doctor" && (
                <label className="owner-field">
                  Daily capacity
                  <input
                    name="capacity"
                    type="number"
                    min="1"
                    max="200"
                    required
                    defaultValue={edit.capacity || 30}
                  />
                </label>
              )}
              <label className="owner-field">
                Shift start · IST
                <input
                  name="shiftStart"
                  type="time"
                  defaultValue={edit.shiftStart || "00:00"}
                  required
                />
              </label>
              <label className="owner-field">
                Shift end · IST
                <input
                  name="shiftEnd"
                  type="time"
                  defaultValue={edit.shiftEnd || "23:59"}
                  required
                />
              </label>
              <fieldset className="week">
                <legend>Clinic days</legend>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (d, i) => (
                    <label key={d}>
                      <input
                        type="checkbox"
                        name="days"
                        value={i}
                        defaultChecked={edit.days?.includes(i) ?? true}
                      />{" "}
                      {d}
                    </label>
                  ),
                )}
              </fieldset>
            </>
          )}
          <label className="owner-field">
            Access
            <select
              name="status"
              defaultValue={pending ? "disabled" : edit.status}
            >
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </label>
          <label className="owner-field">
            {edit._id ? "New password" : "Password"}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required={!edit._id || pending}
              minLength={12}
              maxLength={72}
            />
            <small>
              Use at least 12 characters.
              {edit._id &&
                !pending &&
                " Leave blank to keep the current password."}
            </small>
          </label>
          {edit._id && (
            <p>
              Saving signs this person out. Disabling access preserves their
              records.
            </p>
          )}
          {error && (
            <p className="owner-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => open(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {edit._id ? "Save changes" : "Create account"}
            </Button>
          </footer>
        </form>
      ) : (
        <section className="owner-box">
          <label className="owner-field">
            Search staff
            <input
              type="search"
              placeholder="Name, email, role or access"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {!visible.length && (
            <div className="owner-empty">
              <FiUsers size={32} />
              <h2>{staff.length ? "No matches" : "No staff yet"}</h2>
              <p>
                {staff.length
                  ? "Try another search."
                  : "Add a doctor or receptionist to get started."}
              </p>
            </div>
          )}
          {visible.map((person) => (
            <article key={person._id}>
              <div>
                <strong>
                  {person.name}
                  {person.demo ? " · Demo" : ""}
                </strong>
                <p>{person.email}</p>
              </div>
              <span>{person.role}</span>
              <b className={person.status}>{person.status}</b>
              <Button
                size="sm"
                variant="secondary"
                icon={<FiEdit2 />}
                aria-label={"Manage " + person.name}
                onClick={() => open(person)}
              >
                Manage
              </Button>
            </article>
          ))}
        </section>
      )}
      {!edit && (
        <section className="owner-box owner-history">
          <h2>Security</h2>
          {session.mfa ? (
            <p>Authenticator enabled</p>
          ) : (
            <form className="visit-form" onSubmit={enroll}>
              {pendingKey && (
                <>
                  <p>
                    Save this private setup key in your authenticator and keep
                    an offline backup before confirming.
                  </p>
                  <code>{pendingKey}</code>
                  <label>
                    Six-digit code
                    <input name="otp" required inputMode="numeric" />
                  </label>
                </>
              )}
              <Button loading={busy} type="submit">
                {pendingKey ? "Verify and enable" : "Set up authenticator"}
              </Button>
            </form>
          )}
          <details>
            <summary>Recent activity · IST</summary>
            {report?.events.map((e) => (
              <p key={e._id}>
                {new Date(e.at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}{" "}
                · {e.actor.split(":")[0]} · {e.action}
              </p>
            ))}
          </details>
        </section>
      )}
    </main>
  );
}
