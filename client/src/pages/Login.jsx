import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api/api";
import Input from "../components/Input";
import Button from "../components/Button";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.user.role);

      const role = res.data.user.role;

      alert("Login successful");

      if (role === "doctor") {
        navigate("/doctor");
      } else if (role === "receptionist") {
        navigate("/reception");
      } else {
        navigate("/dashboard");
      }

    } catch (error) {
      alert(error.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h2>Clinic Queue System</h2>

        <Input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Button text="Login" onClick={handleLogin} />

        <div className="auth-link">
          New user? <Link to="/register">Register</Link>
        </div>

      </div>
    </div>
  );
}

export default Login;