import axios from "axios";
export const base =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");
const API = axios.create({
  baseURL: base,
  timeout: 60000,
  withCredentials: true,
  headers: { "X-ClinicQ": "1" },
});
API.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && e.config.url !== "/users/profile")
      window.location.replace("/");
    return Promise.reject(e);
  },
);
export default API;
