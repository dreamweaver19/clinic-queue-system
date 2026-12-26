import Install from "../components/Install";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import API from "../api/api";
import {
  FiMail,
  FiLock,
  FiActivity,
  FiUser,
  FiHeart,
  FiClipboard,
} from "react-icons/fi";
import "../styles/auth.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState("");
  const { login, isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const loading = Boolean(pending);

  if (isAuthenticated) {
    const redirectMap = {
      patient: "/dashboard",
      doctor: "/doctor",
      receptionist: "/reception",
    };
    return <Navigate to={redirectMap[user?.role] || "/dashboard"} replace />;
  }

  const signIn = async (demoRole) => {
    if (loading) return;
    if (!demoRole && (!email || !password)) {
      showToast("Please fill in all fields", "warning");
      return;
    }

    setPending(demoRole || "regular");
    try {
      const res = demoRole
        ? await API.post("/auth/demo", { role: demoRole })
        : await API.post("/auth/login", { email, password });
      login(res.data.user);
      showToast(demoRole ? "Demo ready" : "Welcome back!", "success");
    } catch (error) {
      showToast(error.response?.data?.message || "Login failed", "error");
    } finally {
      setPending("");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-shapes">
        <div className="auth-shape auth-shape-1" />
        <div className="auth-shape auth-shape-2" />
        <div className="auth-shape auth-shape-3" />
      </div>

      <div className="auth-card login-card">
        <div className="auth-logo">
          <FiActivity size={28} />
        </div>
        <h1 className="auth-title">Welcome to ClinicQ</h1>

        <section className="demo-login" aria-labelledby="demo-heading">
          <h2 id="demo-heading">Try a demo</h2>
          <div className="demo-roles">
            {[
              ["Patient", FiUser],
              ["Doctor", FiHeart],
              ["Receptionist", FiClipboard],
            ].map(([label, Icon]) => {
              const role = label.toLowerCase();
              return (
                <button
                  type="button"
                  key={role}
                  disabled={loading}
                  aria-busy={pending === role}
                  onClick={() => signIn(role)}
                >
                  <Icon aria-hidden="true" size={20} />
                  {label}
                </button>
              );
            })}
          </div>
          <p aria-live="polite">
            {pending && pending !== "regular"
              ? "Opening " + pending + " demo…"
              : "Shared practice queue · Use fictional details only"}
          </p>
        </section>
        <div className="tour-links">
          <a href="/tour.mp4" target="_blank" rel="noreferrer">
            ▶ Watch the walkthrough
          </a>
          <Install />
        </div>
        <div className="login-divider">or sign in with email</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            signIn();
          }}
          className="auth-form"
        >
          <label className="visible-label" htmlFor="email">
            Email address
          </label>
          <div className="auth-input-wrapper">
            <FiMail className="auth-input-icon" />
            <input
              id="email"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-input"
              autoComplete="email"
            />
          </div>

          <label className="visible-label" htmlFor="password">
            Password
          </label>
          <div className="auth-input-wrapper">
            <FiLock className="auth-input-icon" />
            <input
              id="password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="auth-input"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {pending === "regular" ? (
              <span className="auth-spinner" />
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
        <p className="auth-footer">
          <Link to="/admin">Clinic owner sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
