import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import SaveEventButton from '../components/SaveEventButton.jsx';

function formatEventDate(value) {
  if (!value) {
    return 'Date to be announced';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date to be announced';
  }
  return date.toLocaleString(undefined, {
    dateStyle: 'full',
    timeStyle: 'short',
  });
}

function splitParagraphs(text) {
  if (!text) {
    return [];
  }
  return text
    .trim()
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function EventDetailView({
  user = null,
  savedEventIds = new Set(),
  onToggleSave,
}) {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadEvent() {
      setLoading(true);
      setNotFound(false);
      setError('');
      setEvent(null);

      try {
        const res = await apiFetch(
          `/api/events/${encodeURIComponent(slug || '')}`,
        );
        if (res.status === 404) {
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setEvent(data.event || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load event details.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadEvent();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const badgeProps = event ? getCampusBadgeProps(event.campus_slug) : null;
  const paragraphs = event ? splitParagraphs(event.body) : [];
  const isPast = Boolean(
    event?.starts_at && new Date(event.starts_at).getTime() < Date.now(),
  );
  const hasSocialLinks = Boolean(
    event?.club_instagram_url || event?.club_whatsapp_url,
  );

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/" className="text-decoration-none">
          &larr; Back to upcoming events
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>Loading event details...</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">Event not found</h1>
          <p className="mb-3">
            This event does not exist or is not currently published.
          </p>
          <Link to="/" className="btn btn-primary btn-sm">
            Browse upcoming events
          </Link>
        </Alert>
      )}

      {!loading && !notFound && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !notFound && !error && event && (
        <Row className="g-4">
          <Col lg={8}>
            <article>
              <div className="d-flex flex-wrap gap-2 mb-3">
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
                {isPast && <Badge bg="dark">Past event</Badge>}
              </div>

              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                <h1 className="mb-0">{event.title}</h1>
                <SaveEventButton
                  eventId={event.id}
                  eventTitle={event.title}
                  user={user}
                  isSaved={savedEventIds.has(event.id)}
                  onToggle={onToggleSave}
                  label="Save event"
                />
              </div>

              <Card className="mb-4">
                <Card.Body>
                  <dl className="row mb-0">
                    <dt className="col-sm-3 text-muted">Date &amp; Time</dt>
                    <dd className="col-sm-9">
                      {event.starts_at ? (
                        <time dateTime={event.starts_at}>
                          {formatEventDate(event.starts_at)}
                        </time>
                      ) : (
                        'Date to be announced'
                      )}
                    </dd>

                    <dt className="col-sm-3 text-muted">Venue</dt>
                    <dd className="col-sm-9">
                      {event.venue || 'To be announced'}
                    </dd>

                    <dt className="col-sm-3 text-muted">Campus</dt>
                    <dd className="col-sm-9">
                      {event.campus_name || 'Unspecified'}
                    </dd>

                    <dt className="col-sm-3 text-muted">Category</dt>
                    <dd className="col-sm-9">
                      {event.category_name || 'General'}
                    </dd>

                    <dt className="col-sm-3 text-muted mb-sm-0">Attendance</dt>
                    <dd className="col-sm-9 mb-0">
                      {event.open_to_non_members
                        ? 'Open to all students (non-members welcome)'
                        : 'Club members only'}
                    </dd>
                  </dl>
                </Card.Body>
              </Card>

              <section aria-labelledby="event-about-heading">
                <h2 id="event-about-heading" className="h5 mb-3">
                  About this event
                </h2>
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p className="text-muted">
                    No additional description provided.
                  </p>
                )}
              </section>
            </article>
          </Col>

          <Col lg={4}>
            <aside aria-label="Host club details">
              <Card className="shadow-sm">
                <Card.Body>
                  <div className="text-uppercase text-muted small fw-semibold mb-1">
                    Hosted by
                  </div>
                  <h2 className="h5 mb-2">
                    <Link
                      to={`/clubs/${event.club_slug}`}
                      className="text-decoration-none text-dark"
                    >
                      {event.club_name}
                    </Link>
                  </h2>
                  {event.club_description && (
                    <p className="text-muted small mb-3">
                      {event.club_description}
                    </p>
                  )}

                  <div className="d-grid gap-2">
                    <Link
                      to={`/clubs/${event.club_slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View club page
                    </Link>

                    {event.club_instagram_url && (
                      <a
                        href={event.club_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-secondary btn-sm"
                      >
                        Follow on Instagram
                        <span className="visually-hidden">
                          {' '}
                          — {event.club_name} (opens in a new tab)
                        </span>
                      </a>
                    )}

                    {event.club_whatsapp_url && (
                      <a
                        href={event.club_whatsapp_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-success btn-sm"
                      >
                        Join WhatsApp Community
                        <span className="visually-hidden">
                          {' '}
                          — {event.club_name} (opens in a new tab)
                        </span>
                      </a>
                    )}
                  </div>

                  <p className="text-muted small mt-3 mb-0">
                    {hasSocialLinks
                      ? "Questions or RSVP updates? Reach out directly via the club's official channels above."
                      : 'See the student clubs directory for more clubs across campus.'}
                  </p>
                </Card.Body>
              </Card>
            </aside>
          </Col>
        </Row>
      )}
    </div>
  );
}
