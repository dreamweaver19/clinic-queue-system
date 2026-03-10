import { useNavigate } from "react-router-dom";

function Sidebar() {

  const navigate = useNavigate();
  const role = localStorage.getItem("role");

  return (
    <div
      style={{
        width: "200px",
        background: "#1976d2",
        color: "white",
        height: "100vh",
        padding: "20px",
        position: "fixed"
      }}
    >
      <h3>Clinic</h3>

      {role === "patient" && (
        <>
          <p onClick={() => navigate("/dashboard")} style={{cursor:"pointer"}}>
            Dashboard
          </p>

          <p onClick={() => navigate("/appointments")} style={{cursor:"pointer"}}>
            My Appointments
          </p>
        </>
      )}

      {role === "doctor" && (
        <>
          <p onClick={() => navigate("/doctor")} style={{cursor:"pointer"}}>
            Dashboard
          </p>

          <p onClick={() => navigate("/queue")} style={{cursor:"pointer"}}>
            Patient Queue
          </p>
        </>
      )}

      {role === "receptionist" && (
        <>
          <p onClick={() => navigate("/reception")} style={{cursor:"pointer"}}>
            Dashboard
          </p>
        </>
      )}

      <p
        onClick={() => {
          localStorage.clear();
          navigate("/");
        }}
        style={{cursor:"pointer"}}
      >
        Logout
      </p>

    </div>
  );
}

export default Sidebar;