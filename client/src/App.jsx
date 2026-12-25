import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Admin from "./pages/Admin";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import ReceptionistDashboard from "./pages/ReceptionistDashboard";
import QueueDisplay from "./pages/QueueDisplay";

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Auth pages */}
            <Route path="/" element={<Login />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/register" element={<Register />} />

            {/* Protected dashboard pages with shared layout */}
            <Route element={
              <ProtectedRoute allowedRoles={["patient", "doctor", "receptionist"]}>
                <Layout />
              </ProtectedRoute>
            }>
              <Route path="/dashboard" element={
                <ProtectedRoute allowedRoles={["patient"]}><PatientDashboard /></ProtectedRoute>
              } />
              <Route path="/appointments" element={
                <ProtectedRoute allowedRoles={["patient"]}><PatientDashboard /></ProtectedRoute>
              } />
              <Route path="/doctor" element={
                <ProtectedRoute allowedRoles={["doctor"]}><DoctorDashboard /></ProtectedRoute>
              } />
              <Route path="/queue" element={
                <ProtectedRoute allowedRoles={["doctor"]}><DoctorDashboard /></ProtectedRoute>
              } />
              <Route path="/reception" element={
                <ProtectedRoute allowedRoles={["receptionist"]}><ReceptionistDashboard /></ProtectedRoute>
              } />
            </Route>

            {/* Public queue display — no auth */}
            <Route path="/display" element={<QueueDisplay />} />

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;