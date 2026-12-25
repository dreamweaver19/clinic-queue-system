import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import API from "../api/api";
import { FiMail, FiLock, FiActivity } from "react-icons/fi";
import "../styles/auth.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (isAuthenticated) {
    const redirectMap = {
      patient: "/dashboard",
      doctor: "/doctor",
      receptionist: "/reception",
    };
    return <Navigate to={redirectMap[user?.role] || "/dashboard"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast("Please fill in all fields", "warning");
      return;
    }

    setLoading(true);
    try {
      const res = await API.post("/auth/login", { email, password });
      login(res.data.user);
      showToast("Welcome back!", "success");
      const role = res.data.user.role;
      const redirectMap = { doctor: "/doctor", receptionist: "/reception" };
      navigate(redirectMap[role] || "/dashboard");
    } catch (error) {
      showToast(error.response?.data?.message || "Login failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-shapes">
        <div className="auth-shape auth-shape-1" />
        <div className="auth-shape auth-shape-2" />
        <div className="auth-shape auth-shape-3" />
      </div>

      <div className="auth-card">
        <div className="auth-logo">
          <FiActivity size={28} />
        </div>
        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle">Sign in to ClinicQ Dashboard</p>

        <form onSubmit={handleSubmit} className="auth-form">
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
            {loading ? <span className="auth-spinner" /> : "Sign In"}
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
