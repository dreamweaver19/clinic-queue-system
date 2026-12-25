import { createContext, useContext, useEffect, useState } from "react";
import API from "../api/api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    let current = true;
    API.get("/users/profile")
      .then((r) => {
        if (current) setUser(r.data.user);
      })
      .catch(() => {})
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, []);
  async function logout() {
    try {
      await API.post("/auth/logout");
      setUser(null);
    } catch {
      window.alert("Sign-out failed. Check your connection and try again.");
    }
  }
  return (
    <AuthContext.Provider
      value={{ user, loading, login: setUser, logout, isAuthenticated: !!user }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
