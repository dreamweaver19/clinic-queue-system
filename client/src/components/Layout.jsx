import { useState } from "react";
import { Outlet } from "react-router-dom";
import Feedback from "./Feedback";
import Sidebar from "./Sidebar";
import { useAuth } from "../context/AuthContext";
import { FiMenu, FiMoon, FiSun, FiLogOut } from "react-icons/fi";
import "../styles/layout.css";

function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 768);
  const [darkMode, setDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.setAttribute(
      "data-theme",
      !darkMode ? "dark" : "light",
    );
  };

  return (
    <div className="layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={`layout-main ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
        <header className="topbar">
          <button
            className="topbar-menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            <FiMenu size={20} />
          </button>

          <div className="topbar-right">
            <Feedback />
            <button
              className="topbar-icon-btn"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
            >
              {darkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
            </button>

            <div className="topbar-user">
              <div className="topbar-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="topbar-user-info">
                <span className="topbar-user-name">{user?.name}</span>
                <span className="topbar-user-role">{user?.role}</span>
              </div>
            </div>

            <button
              className="topbar-icon-btn topbar-logout"
              onClick={logout}
              aria-label="Logout"
            >
              <FiLogOut size={18} />
            </button>
          </div>
        </header>

        <main className="layout-content">
          {user?.demo && (
            <aside className="demo-strip">
              <strong>Demo mode</strong> · Use fictional details only. Shared
              visits reset at midnight IST.
              {user.role !== "patient" && (
                <div>
                  Shift ·{" "}
                  {user.days.length === 7
                    ? "Every day"
                    : user.days
                        .map(
                          (d) =>
                            ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                              d
                            ],
                        )
                        .join(", ")}{" "}
                  · {user.shiftStart}–{user.shiftEnd} IST
                </div>
              )}
            </aside>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
