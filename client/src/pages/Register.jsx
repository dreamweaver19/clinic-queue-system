import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import API from "../api/api";
import { FiUser, FiMail, FiLock, FiUsers, FiActivity } from "react-icons/fi";
import "../styles/auth.css";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) { showToast("Please fill in all fields", "warning"); return; }
    if (password.length < 6) { showToast("Password must be at least 6 characters", "warning"); return; }

    setLoading(true);
    try {
      await API.post("/auth/register", { name, email, password, role });
      showToast("Account created successfully!", "success");
      navigate("/");
    } catch (error) {
      showToast(error.response?.data?.message || "Registration failed", "error");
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
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join ClinicQ today</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-input-wrapper">
            <FiUser className="auth-input-icon" />
            <input type="text" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="auth-input" autoComplete="name" />
          </div>

          <div className="auth-input-wrapper">
            <FiMail className="auth-input-icon" />
            <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input" autoComplete="email" />
          </div>

          <div className="auth-input-wrapper">
            <FiLock className="auth-input-icon" />
            <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="auth-input" autoComplete="new-password" />
          </div>

          <div className="auth-input-wrapper">
            <FiUsers className="auth-input-icon" />
            <select value={role} onChange={(e) => setRole(e.target.value)} className="auth-select">
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
            </select>
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? <span className="auth-spinner" /> : "Create Account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;