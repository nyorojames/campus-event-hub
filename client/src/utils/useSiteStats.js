import { useEffect, useState } from 'react';
import { apiFetch } from './api.js';

// How often the browser tells the server "I am still on the site"
const PING_INTERVAL_MS = 30_000;

/**
 * Pings GET /api/visits/ping when the site opens and every 30 seconds.
 * The server counts the visit (once per IP every 2 hours) and marks this
 * browser as online, then answers with { totalVisits, onlineUsers }.
 *
 * App.jsx calls this once for the whole site, so it also runs on the Admin
 * Console (which has no footer). Returns the latest numbers, or null at first.
 */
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

    ping();
    const timer = setInterval(ping, PING_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return stats;
}
