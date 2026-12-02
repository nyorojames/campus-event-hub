import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import SaveEventButton from '../components/SaveEventButton.jsx';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

function truncateText(text, maxLength = 140) {
  if (!text) return '';
  const normalized = text.trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

function formatEventDate(value, locale, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function SavedEventsView({ user, savedEventIds, onToggleSave }) {
  const { locale, t } = useLanguage();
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
          {events.map((event) => {
            const badgeProps = getCampusBadgeProps(event.campus_slug);
            const excerpt = truncateText(event.body, 140);
            const isPastEvent =
              Boolean(event.starts_at) &&
              new Date(event.starts_at).getTime() < Date.now();

            return (
              <Col key={event.id}>
                <Card as="article" className="h-100 shadow-sm card-hover">
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      {event.campus_name && (
                        <Badge {...badgeProps}>{event.campus_name}</Badge>
                      )}
                      {event.category_name && (
                        <Badge bg="light" text="dark" className="border">
                          {event.category_name}
                        </Badge>
                      )}
                      <Badge
                        bg={event.open_to_non_members ? 'info' : 'secondary'}
                        text={event.open_to_non_members ? 'dark' : undefined}
                      >
                        {event.open_to_non_members
                          ? t('common.openToAll')
                          : t('common.membersOnly')}
                      </Badge>
                      {isPastEvent && (
                        <Badge bg="warning" text="dark">
                          {t('common.pastEvent')}
                        </Badge>
                      )}
                    </div>

                    <Card.Title as="h2" className="h5 mb-2">
                      <Link
                        to={`/events/${event.slug}`}
                        className="text-decoration-none text-dark"
                      >
                        {event.title}
                      </Link>
                    </Card.Title>

                    <div className="small text-muted mb-2">
                      <div>
                        <strong>{t('home.when')}</strong>{' '}
                        {event.starts_at ? (
                          <time dateTime={event.starts_at}>
                            {formatEventDate(
                              event.starts_at,
                              locale,
                              t('common.dateTba')
                            )}
                          </time>
                        ) : (
                          t('common.dateTba')
                        )}
                      </div>
                      {event.venue && (
                        <div>
                          <strong>{t('home.where')}</strong> {event.venue}
                        </div>
                      )}
                      <div>
                        <strong>{t('home.hostedBy')}</strong>{' '}
                        <Link
                          to={`/clubs/${event.club_slug}`}
                          className="text-decoration-none"
                        >
                          {event.club_name}
                        </Link>
                      </div>
                    </div>

                    {excerpt && (
                      <Card.Text className="text-muted small mb-0">
                        {excerpt}
                      </Card.Text>
                    )}
                  </Card.Body>

                  <Card.Footer
                    as="footer"
                    className="bg-transparent border-top-0 pt-0 d-flex flex-wrap justify-content-between align-items-center gap-2"
                  >
                    <Link
                      to={`/events/${event.slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      {t('home.viewDetails')}
                      <span className="visually-hidden"> — {event.title}</span>
                    </Link>

                    <SaveEventButton
                      eventId={event.id}
                      eventTitle={event.title}
                      user={user}
                      isSaved={savedEventIds.has(event.id)}
                      onToggle={handleUnsave}
                    />
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}
