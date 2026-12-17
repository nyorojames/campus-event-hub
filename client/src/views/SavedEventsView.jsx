import { useEffect, useState } from 'react';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import EventCard from '../components/EventCard.jsx';

export default function SavedEventsView({ user, savedEventIds, onToggleSave }) {
  const { t } = useLanguage();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadSaved() {
      setLoading(true);
      setError('');

      try {
        const res = await apiFetch('/api/saved-events');
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setEvents(data.events || []);
      } catch (err) {
        if (!cancelled) setError(err.message || '__fallback__');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSaved();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUnsave(eventId) {
    setError('');
    try {
      const stillSaved = await onToggleSave(eventId);
      if (stillSaved === false) {
        setEvents((prev) => prev.filter((item) => item.id !== eventId));
      } else {
        setError('__server__');
      }
    } catch {
      setError('__server__');
    }
  }

  const displayError =
    error === '__fallback__'
      ? t('saved.loadError')
      : error === '__server__'
        ? t('app.serverError')
        : error;

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-2">{t('saved.title')}</h1>
        <p className="text-muted mb-0">{t('saved.subtitle')}</p>
      </div>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('saved.loading')}</span>
        </div>
      )}

      {!loading && displayError && (
        <Alert variant="danger" role="alert">
          {displayError}
        </Alert>
      )}

      {!loading && !displayError && events.length === 0 && (
        <Alert variant="light" className="border" role="status">
          <div className="fw-semibold mb-1">{t('saved.emptyTitle')}</div>
          <p className="text-muted mb-3">{t('saved.emptyBody')}</p>
          <Link to="/" className="btn btn-primary btn-sm">
            {t('saved.browseEvents')}
          </Link>
        </Alert>
      )}

      {!loading && !displayError && events.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {events.map((event) => (
            <Col key={event.id}>
              <EventCard
                event={event}
                user={user}
                isSaved={savedEventIds.has(event.id)}
                onToggleSave={handleUnsave}
              />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
