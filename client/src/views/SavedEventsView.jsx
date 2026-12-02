import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import SaveEventButton from '../components/SaveEventButton.jsx';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';

function truncateText(text, maxLength = 140) {
  if (!text) {
    return '';
  }
  const normalized = text.trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

function formatEventDate(value) {
  if (!value) {
    return 'Date to be announced';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date to be announced';
  }
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function SavedEventsView({ user, savedEventIds, onToggleSave }) {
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
        if (!cancelled) {
          setEvents(data.events || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load your saved events.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSaved();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUnsave(eventId) {
    const stillSaved = await onToggleSave(eventId);
    if (stillSaved === false) {
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-2">Saved Events</h1>
        <p className="text-muted mb-0">
          Events you bookmarked, ordered soonest first.
        </p>
      </div>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" />
          <span>Loading your saved events...</span>
        </div>
      )}

      {!loading && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && events.length === 0 && (
        <Alert variant="light" className="border" role="status">
          <div className="fw-semibold mb-1">
            You haven&apos;t saved any events yet.
          </div>
          <p className="text-muted mb-3">
            Bookmark events you plan to attend so they appear here.
          </p>
          <Link to="/" className="btn btn-primary btn-sm">
            Browse upcoming events
          </Link>
        </Alert>
      )}

      {!loading && !error && events.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {events.map((event) => {
            const badgeProps = getCampusBadgeProps(event.campus_slug);
            const excerpt = truncateText(event.body, 140);

            return (
              <Col key={event.id}>
                <Card as="article" className="h-100 shadow-sm">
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
                          ? 'Open to non-members'
                          : 'Members only'}
                      </Badge>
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
                        <strong>When:</strong>{' '}
                        {event.starts_at ? (
                          <time dateTime={event.starts_at}>
                            {formatEventDate(event.starts_at)}
                          </time>
                        ) : (
                          'Date to be announced'
                        )}
                      </div>
                      {event.venue && (
                        <div>
                          <strong>Where:</strong> {event.venue}
                        </div>
                      )}
                      <div>
                        <strong>Hosted by:</strong>{' '}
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
                      View details
                      <span className="visually-hidden">
                        {' '}
                        for {event.title}
                      </span>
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
