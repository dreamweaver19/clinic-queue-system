import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";

import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import ReceptionistDashboard from "./pages/ReceptionistDashboard";

import QueueDisplay from "./pages/QueueDisplay";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* Authentication */}
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Patient */}
        <Route path="/dashboard" element={<PatientDashboard />} />
        <Route path="/appointments" element={<PatientDashboard />} />

        {/* Doctor */}
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/queue" element={<DoctorDashboard />} />

        {/* Receptionist */}
        <Route path="/reception" element={<ReceptionistDashboard />} />

        {/* Queue Display */}
        <Route path="/display" element={<QueueDisplay />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;