function Navbar() {
  const role = localStorage.getItem("role");

  const logout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return (
    <div
      style={{
        background: "#1976d2",
        color: "white",
        padding: "12px 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <b>Clinic Queue System</b>

      <div>
        {role && (
          <span style={{ marginRight: "15px" }}>
            {role.toUpperCase()}
          </span>
        )}
        <button
          onClick={logout}
          style={{
            background: "white",
            color: "#1976d2",
            border: "none",
            padding: "6px 12px",
            cursor: "pointer",
            borderRadius: "4px",
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}

export default Navbar;
