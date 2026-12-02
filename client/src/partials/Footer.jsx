import { useEffect } from 'react';
import { Container } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';

let inFlightVisitPing = null;

function pingVisitDeduped() {
  if (!inFlightVisitPing) {
    inFlightVisitPing = apiFetch('/api/visits/ping').finally(() => {
      inFlightVisitPing = null;
    });
  }
  return inFlightVisitPing;
}

export default function Footer({ user }) {
  useEffect(() => {
    function sendPing() {
      pingVisitDeduped().catch(() => {
        // Ignore transient network failures for silent analytics pings
      });
    }

    sendPing();
    if (!user) {
      return undefined;
    }

    const timer = setInterval(sendPing, 120_000);
    return () => {
      clearInterval(timer);
    };
  }, [user]);

  return (
    <footer className="border-top mt-5 py-3 text-muted small">
      <Container className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span>Campus Event Hub — Samsun University</span>

        <div className="d-flex flex-wrap align-items-center gap-3">
          <span>Student events &amp; announcements</span>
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
