import { useEffect, useState } from "react";
import API, { base } from "../api/api";
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function useLive(path) {
  const [state, set] = useState({}),
    [connected, connect] = useState(false);
  useEffect(() => {
    let current = true,
      cancel,
      timer,
      delay = 30000;
    const stream = new EventSource(base + "/events");
    async function refresh() {
      clearTimeout(timer);
      cancel?.abort();
      const controller = (cancel = new AbortController());
      try {
        const r = await API.get(path, { signal: controller.signal });
        if (!current || controller.signal.aborted) return;
        set({ path, data: r.data, time: new Date().toLocaleTimeString() });
        delay = 30000;
      } catch (e) {
        if (!current || controller.signal.aborted) return;
        delay = Math.min(120000, delay * 2);
        set((old) => ({
          ...old,
          path,
          error: e.response?.data?.message || "Connection lost. Retrying…",
        }));
      }
      if (current) timer = setTimeout(refresh, delay);
    }
    stream.onopen = () => connect(true);
    stream.onerror = () => connect(false);
    stream.onmessage = refresh;
    const fallback = setTimeout(refresh, 1500);
    stream.addEventListener("message", () => clearTimeout(fallback), {
      once: true,
    });
    return () => {
      current = false;
      stream.close();
      cancel?.abort();
      clearTimeout(timer);
      clearTimeout(fallback);
    };
  }, [path]);
  return { ...(state.path === path ? state : {}), connected };
}
export function Live({ state }) {
  return (
    <p className="live-info" role="status">
      {state.error ||
        (!state.time
          ? "Connecting…"
          : (state.connected ? "● Live" : "Periodic refresh") +
            " · Updated " +
            state.time +
            " · Clinic times in IST")}
    </p>
  );
}
export function Receipt({ id }) {
  return (
    <a
      className="btn btn-secondary btn-sm"
      href={base + "/appointments/receipt/" + id}
      download
    >
      Receipt ↓
    </a>
  );
}
