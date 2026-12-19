import { useEffect, useState } from 'react';
import { apiFetch } from './api.js';

// How often the browser tells the server "I am still on the site"
const PING_INTERVAL_MS = 30_000;

// Calls GET /api/visits/ping now and every 30 seconds.
// Returns { totalVisits, todayVisits, onlineUsers }, or null before the first answer.
export function useSiteStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function ping() {
      try {
        const res = await apiFetch('/api/visits/ping');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setStats(data);
      } catch {
        // A failed ping only means the numbers are not refreshed this time
      }
    }

    // Ping now, then every 30 seconds; stop the timer when the app closes
    ping();
    const timer = setInterval(ping, PING_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return stats;
}
