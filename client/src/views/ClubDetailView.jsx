import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import SaveEventButton from '../components/SaveEventButton.jsx';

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

function formatShortDate(value) {
  if (!value) {
    return 'Recently';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  return date.toLocaleDateString(undefined, {
    dateStyle: 'medium',
  });
}

export default function ClubDetailView({
  user = null,
  savedEventIds = new Set(),
  onToggleSave,
}) {
  const { slug } = useParams();
  const [club, setClub] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadClubDetails() {
      setLoading(true);
      setNotFound(false);
      setError('');
      setClub(null);
      setUpcomingEvents([]);
      setAnnouncements([]);
      setAlbums([]);

      try {
        const res = await apiFetch(
          `/api/clubs/${encodeURIComponent(slug || '')}`,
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
          setClub(data.club || null);
          setUpcomingEvents(data.upcomingEvents || []);
          setAnnouncements(data.announcements || []);
          setAlbums(data.albums || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load club details.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadClubDetails();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const clubBadgeProps = club ? getCampusBadgeProps(club.campus_slug) : null;
  const hasSocialLinks = Boolean(club?.instagram_url || club?.whatsapp_url);

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/clubs" className="text-decoration-none">
          &larr; Back to student clubs
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>Loading club details...</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">Club not found</h1>
          <p className="mb-3">
            This student club does not exist or is currently inactive.
          </p>
          <Link to="/clubs" className="btn btn-primary btn-sm">
            Browse all clubs
          </Link>
        </Alert>
      )}

      {!loading && !notFound && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !notFound && !error && club && (
        <div>
          <Card
            as="section"
            aria-labelledby="club-title"
            className="shadow-sm mb-4"
          >
            <Card.Body>
              {club.campus_name && (
                <Badge {...clubBadgeProps}>{club.campus_name}</Badge>
              )}

              <h1 id="club-title" className="h2 mt-2 mb-2">
                {club.name}
              </h1>

              <p className="text-muted mb-0">
                {club.description || 'No description provided yet.'}
              </p>

              {hasSocialLinks && (
                <div className="d-flex flex-wrap gap-2 mt-3">
                  {club.instagram_url && (
                    <a
                      href={club.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-secondary btn-sm"
                    >
                      Follow on Instagram
                      <span className="visually-hidden">
                        {' '}
                        — {club.name} (opens in a new tab)
                      </span>
                    </a>
                  )}
                  {club.whatsapp_url && (
                    <a
                      href={club.whatsapp_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-success btn-sm"
                    >
                      Join WhatsApp Community
                      <span className="visually-hidden">
                        {' '}
                        — {club.name} (opens in a new tab)
                      </span>
                    </a>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>

          <section aria-labelledby="club-events-heading" className="mb-5">
            <h2 id="club-events-heading" className="h4 mb-3">
              Upcoming Events ({upcomingEvents.length})
            </h2>

            {upcomingEvents.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                No upcoming events scheduled by this club yet.
              </Alert>
            ) : (
              <Row xs={1} md={2} lg={3} className="g-4">
                {upcomingEvents.map((event) => {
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
                              bg={
                                event.open_to_non_members ? 'info' : 'secondary'
                              }
                              text={
                                event.open_to_non_members ? 'dark' : undefined
                              }
                            >
                              {event.open_to_non_members
                                ? 'Open to non-members'
                                : 'Members only'}
                            </Badge>
                          </div>

                          <Card.Title as="h3" className="h5 mb-2">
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
                            onToggle={onToggleSave}
                          />
                        </Card.Footer>
                      </Card>
                    </Col>
                  );
                })}
              </Row>
            )}
          </section>

          <section aria-labelledby="club-announcements-heading" className="mb-5">
            <h2 id="club-announcements-heading" className="h4 mb-3">
              Announcements ({announcements.length})
            </h2>

            {announcements.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                No announcements published by this club yet.
              </Alert>
            ) : (
              <Row xs={1} md={2} lg={3} className="g-4">
                {announcements.map((item) => {
                  const badgeProps = item.campus_slug
                    ? getCampusBadgeProps(item.campus_slug)
                    : null;
                  const excerpt = truncateText(item.body, 140);

                  return (
                    <Col key={item.id}>
                      <Card as="article" className="h-100 shadow-sm">
                        <Card.Body className="d-flex flex-column">
                          <div className="d-flex flex-wrap gap-2 mb-2">
                            {item.campus_name ? (
                              <Badge {...badgeProps}>{item.campus_name}</Badge>
                            ) : (
                              <Badge bg="secondary">All Campuses</Badge>
                            )}
                            {item.category_name && (
                              <Badge bg="light" text="dark" className="border">
                                {item.category_name}
                              </Badge>
                            )}
                          </div>

                          <Card.Title as="h3" className="h5 mb-2">
                            <Link
                              to={`/announcements/${item.slug}`}
                              className="text-decoration-none text-dark"
                            >
                              {item.title}
                            </Link>
                          </Card.Title>

                          <div className="small text-muted mb-2">
                            <strong>Posted:</strong>{' '}
                            <time dateTime={item.created_at}>
                              {formatShortDate(item.created_at)}
                            </time>
                          </div>

                          {excerpt && (
                            <Card.Text className="text-muted small mb-0">
                              {excerpt}
                            </Card.Text>
                          )}
                        </Card.Body>

                        <Card.Footer
                          as="footer"
                          className="bg-transparent border-top-0 pt-0"
                        >
                          <Link
                            to={`/announcements/${item.slug}`}
                            className="btn btn-outline-primary btn-sm"
                          >
                            Read announcement
                            <span className="visually-hidden">
                              {' '}
                              — {item.title}
                            </span>
                          </Link>
                        </Card.Footer>
                      </Card>
                    </Col>
                  );
                })}
              </Row>
            )}
          </section>

          <section aria-labelledby="club-albums-heading">
            <h2 id="club-albums-heading" className="h4 mb-3">
              Photo Albums ({albums.length})
            </h2>

            {albums.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                No photo albums shared by this club yet.
              </Alert>
            ) : (
              <Row xs={1} md={2} lg={3} className="g-4">
                {albums.map((album) => (
                  <Col key={album.id}>
                    <Card
                      as="article"
                      className="h-100 shadow-sm overflow-hidden"
                    >
                      {album.cover_photo_path && (
                        <div className="ratio ratio-16x9 bg-light">
                          <img
                            src={album.cover_photo_path}
                            alt={`Cover photo for ${album.title}`}
                            width={640}
                            height={360}
                            loading="lazy"
                            className="w-100 h-100 object-fit-cover"
                          />
                        </div>
                      )}

                      <Card.Body className="d-flex flex-column">
                        <div className="mb-2">
                          <Badge bg="secondary">
                            {album.photo_count} photo(s)
                          </Badge>
                        </div>

                        <Card.Title as="h3" className="h5 mb-2">
                          <Link
                            to={`/albums/${album.slug}`}
                            className="text-decoration-none text-dark"
                          >
                            {album.title}
                          </Link>
                        </Card.Title>

                        {album.post_title && (
                          <div className="small text-muted">
                            Event: {album.post_title}
                          </div>
                        )}
                      </Card.Body>

                      <Card.Footer
                        as="footer"
                        className="bg-transparent border-top-0 pt-0"
                      >
                        <Link
                          to={`/albums/${album.slug}`}
                          className="btn btn-outline-primary btn-sm"
                        >
                          View album
                          <span className="visually-hidden">
                            {' '}
                            — {album.title}
                          </span>
                        </Link>
                      </Card.Footer>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
