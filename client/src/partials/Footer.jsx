import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';

let inFlightStatsRequest = null;

function fetchStatsDeduped() {
  if (!inFlightStatsRequest) {
    inFlightStatsRequest = apiFetch('/api/stats')
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .finally(() => {
        inFlightStatsRequest = null;
      });
  }
  return inFlightStatsRequest;
}

export default function Footer({ user }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const data = await fetchStatsDeduped();
        if (!cancelled && data) {
          setStats(data);
        }
      } catch {
        // Keep footer clean if stats endpoint is temporarily unavailable
      }
    }

    loadStats();
    const timer = setInterval(loadStats, 120_000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user?.id]);

  return (
    <footer className="border-top mt-5 py-3 text-muted small">
      <Container className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span>Campus Event Hub — Samsun University</span>

        <div className="d-flex flex-wrap align-items-center gap-3">
          {stats && (
            <>
              <span>
                Total visits: <strong>{stats.totalVisits}</strong>
              </span>
              <span>
                Online users: <strong>{stats.onlineUsers}</strong>
              </span>
            </>
          )}
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted text-decoration-none"
          >
            Sitemap
          </a>
        </div>
      </Container>
    </footer>
  );
}
