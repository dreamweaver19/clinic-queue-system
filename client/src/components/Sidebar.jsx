import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FiHome,
  FiCalendar,
  FiUsers,
  FiDollarSign,
  FiMonitor,
  FiLogOut,
  FiActivity,
} from "react-icons/fi";
import "../styles/sidebar.css";

function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user?.role;

  const handleLogout = () => {
    logout();
  };

  const navItems = {
    patient: [{ to: "/dashboard", icon: <FiHome />, label: "Dashboard" }],
    doctor: [{ to: "/doctor", icon: <FiHome />, label: "Dashboard" }],
    receptionist: [
      { to: "/reception", icon: <FiDollarSign />, label: "Dashboard" },
    ],
  };

  const items = navItems[role] || [];

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <FiActivity size={24} />
          </div>
          <div className="sidebar-brand">
            <span className="sidebar-brand-name">ClinicQ</span>
            <span className="sidebar-brand-sub">Queue System</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-label">Menu</div>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
              }
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-text">{item.label}</span>
            </NavLink>
          ))}

          <NavLink
            to="/display"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
            }
            onClick={onClose}
          >
            <span className="sidebar-link-icon">
              <FiMonitor />
            </span>
            <span className="sidebar-link-text">Queue Display</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <button
            className="sidebar-link sidebar-logout"
            onClick={handleLogout}
          >
            <span className="sidebar-link-icon">
              <FiLogOut />
            </span>
            <span className="sidebar-link-text">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
