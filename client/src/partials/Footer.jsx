import { useEffect } from 'react';
import { Container } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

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
  const { t } = useLanguage();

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
        <span>{t('footer.brand')}</span>

        <div className="d-flex flex-wrap align-items-center gap-3">
          <span>{t('footer.tagline')}</span>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted text-decoration-none"
          >
            {t('footer.sitemap')}
          </a>
        </div>
      </Container>
    </footer>
  );
}
