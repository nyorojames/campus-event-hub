import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';

function formatPublishedDate(value) {
  if (!value) {
    return 'Date not available';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date not available';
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

export default function AnnouncementDetailView() {
  const { slug } = useParams();
  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadAnnouncement() {
      setLoading(true);
      setNotFound(false);
      setError('');
      setAnnouncement(null);

      try {
        const res = await apiFetch(
          `/api/announcements/${encodeURIComponent(slug || '')}`,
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
          setAnnouncement(data.announcement || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load announcement.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAnnouncement();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const badgeProps = announcement?.campus_slug
    ? getCampusBadgeProps(announcement.campus_slug)
    : null;
  const paragraphs = announcement ? splitParagraphs(announcement.body) : [];
  const hasSocialLinks = Boolean(
    announcement?.club_instagram_url || announcement?.club_whatsapp_url,
  );

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/announcements" className="text-decoration-none">
          &larr; Back to announcements
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" />
          <span>Loading announcement...</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">Announcement not found</h1>
          <p className="mb-3">
            This announcement does not exist or is not currently published.
          </p>
          <Link to="/announcements" className="btn btn-primary btn-sm">
            Browse announcements
          </Link>
        </Alert>
      )}

      {!loading && !notFound && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !notFound && !error && announcement && (
        <Row className="g-4">
          <Col lg={8}>
            <article>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {announcement.campus_name ? (
                  <Badge {...badgeProps}>{announcement.campus_name}</Badge>
                ) : (
                  <Badge bg="secondary">All Campuses</Badge>
                )}
                {announcement.category_name && (
                  <Badge bg="light" text="dark" className="border">
                    {announcement.category_name}
                  </Badge>
                )}
                <Badge bg="info" text="dark">
                  Announcement
                </Badge>
              </div>

              <h1 className="mb-3">{announcement.title}</h1>

              <Card className="mb-4">
                <Card.Body>
                  <dl className="row mb-0">
                    <dt className="col-sm-3 text-muted">Published</dt>
                    <dd className="col-sm-9">
                      {announcement.created_at ? (
                        <time dateTime={announcement.created_at}>
                          {formatPublishedDate(announcement.created_at)}
                        </time>
                      ) : (
                        'Date not available'
                      )}
                    </dd>

                    <dt className="col-sm-3 text-muted">Campus</dt>
                    <dd className="col-sm-9">
                      {announcement.campus_name || 'All campuses'}
                    </dd>

                    <dt className="col-sm-3 text-muted">Category</dt>
                    <dd className="col-sm-9">
                      {announcement.category_name || 'General'}
                    </dd>

                    <dt className="col-sm-3 text-muted mb-sm-0">Club</dt>
                    <dd className="col-sm-9 mb-0">
                      <Link
                        to={`/clubs/${announcement.club_slug}`}
                        className="text-decoration-none"
                      >
                        {announcement.club_name}
                      </Link>
                    </dd>
                  </dl>
                </Card.Body>
              </Card>

              <section aria-labelledby="announcement-body-heading">
                <h2 id="announcement-body-heading" className="h5 mb-3">
                  Announcement details
                </h2>
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p className="text-muted">
                    No additional details provided.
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
                    Posted by
                  </div>
                  <h2 className="h5 mb-2">
                    <Link
                      to={`/clubs/${announcement.club_slug}`}
                      className="text-decoration-none text-dark"
                    >
                      {announcement.club_name}
                    </Link>
                  </h2>
                  {announcement.club_description && (
                    <p className="text-muted small mb-3">
                      {announcement.club_description}
                    </p>
                  )}

                  <div className="d-grid gap-2">
                    <Link
                      to={`/clubs/${announcement.club_slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View club page
                    </Link>

                    {announcement.club_instagram_url && (
                      <a
                        href={announcement.club_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-secondary btn-sm"
                      >
                        Follow on Instagram
                        <span className="visually-hidden">
                          {' '}
                          — {announcement.club_name} (opens in a new tab)
                        </span>
                      </a>
                    )}

                    {announcement.club_whatsapp_url && (
                      <a
                        href={announcement.club_whatsapp_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-success btn-sm"
                      >
                        Join WhatsApp Community
                        <span className="visually-hidden">
                          {' '}
                          — {announcement.club_name} (opens in a new tab)
                        </span>
                      </a>
                    )}
                  </div>

                  <p className="text-muted small mt-3 mb-0">
                    {hasSocialLinks
                      ? "Questions or follow-ups? Reach out directly via the club's official channels above."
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
