import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Col,
  ListGroup,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import SaveEventButton from '../components/SaveEventButton.jsx';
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

function formatShortDate(value, locale, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(locale, { dateStyle: 'medium' });
}

export default function ClubDetailView({
  user = null,
  savedEventIds = new Set(),
  onToggleSave,
}) {
  const { slug } = useParams();
  const { locale, t } = useLanguage();
  const [club, setClub] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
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
      setPastEvents([]);
      setAnnouncements([]);
      setAlbums([]);

      try {
        const res = await apiFetch(
          `/api/clubs/${encodeURIComponent(slug || '')}`
        );
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setClub(data.club || null);
          setUpcomingEvents(data.upcomingEvents || []);
          setPastEvents(data.pastEvents || []);
          setAnnouncements(data.announcements || []);
          setAlbums(data.albums || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || t('club.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadClubDetails();
    return () => {
      cancelled = true;
    };
  }, [slug, t]);

  const clubBadgeProps = club ? getCampusBadgeProps(club.campus_slug) : null;
  const hasSocialLinks = Boolean(club?.instagram_url || club?.whatsapp_url);

  // Albums linked to an event (album.post_id) so past events can link to their photos
  const albumByEventId = new Map(
    albums
      .filter((album) => album.post_id)
      .map((album) => [album.post_id, album])
  );

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/clubs" className="text-decoration-none">
          &larr; {t('club.back')}
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('club.loading')}</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">{t('club.notFoundTitle')}</h1>
          <p className="mb-3">{t('club.notFoundBody')}</p>
          <Link to="/clubs" className="btn btn-primary btn-sm">
            {t('club.browseAll')}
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
                {club.description || t('clubs.noDescription')}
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
                      {t('event.followInstagram')}
                      <span className="visually-hidden">
                        {' '}
                        — {club.name} {t('event.opensNewTab')}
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
                      {t('event.joinWhatsapp')}
                      <span className="visually-hidden">
                        {' '}
                        — {club.name} {t('event.opensNewTab')}
                      </span>
                    </a>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>

          <section aria-labelledby="club-events-heading" className="mb-5">
            <h2 id="club-events-heading" className="h4 mb-3">
              {t('club.upcomingEvents', { count: upcomingEvents.length })}
            </h2>

            {upcomingEvents.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                {t('club.noEvents')}
              </Alert>
            ) : (
              <Row xs={1} md={2} lg={3} className="g-4">
                {upcomingEvents.map((event) => {
                  const badgeProps = getCampusBadgeProps(event.campus_slug);
                  const excerpt = truncateText(event.body, 140);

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
                              bg={
                                event.open_to_non_members ? 'info' : 'secondary'
                              }
                              text={
                                event.open_to_non_members ? 'dark' : undefined
                              }
                            >
                              {event.open_to_non_members
                                ? t('common.openToAll')
                                : t('common.membersOnly')}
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
                            <span className="visually-hidden">
                              {' '}
                              — {event.title}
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

          <section aria-labelledby="club-past-events-heading" className="mb-5">
            <h2 id="club-past-events-heading" className="h4 mb-3">
              {t('club.pastEvents', { count: pastEvents.length })}
            </h2>

            {pastEvents.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                {t('club.noPastEvents')}
              </Alert>
            ) : (
              <ListGroup as="ul" className="shadow-sm">
                {pastEvents.map((event) => {
                  const album = albumByEventId.get(event.id);

                  return (
                    <ListGroup.Item
                      as="li"
                      key={event.id}
                      className="d-flex flex-wrap justify-content-between align-items-center gap-2"
                    >
                      <div>
                        <Link
                          to={`/events/${event.slug}`}
                          className="fw-semibold text-decoration-none"
                        >
                          {event.title}
                        </Link>
                        <div className="small text-muted">
                          <time dateTime={event.starts_at}>
                            {formatEventDate(
                              event.starts_at,
                              locale,
                              t('common.dateTba')
                            )}
                          </time>
                          {event.venue && <> · {event.venue}</>}
                        </div>
                      </div>

                      <div className="d-flex flex-wrap gap-2 align-items-center">
                        {event.category_name && (
                          <Badge bg="light" text="dark" className="border">
                            {event.category_name}
                          </Badge>
                        )}
                        {album && album.photo_count > 0 && (
                          <Link
                            to={`/albums/${album.slug}`}
                            className="btn btn-outline-secondary btn-sm"
                          >
                            {t('club.eventPhotos', { count: album.photo_count })}
                            <span className="visually-hidden">
                              {' '}
                              — {event.title}
                            </span>
                          </Link>
                        )}
                      </div>
                    </ListGroup.Item>
                  );
                })}
              </ListGroup>
            )}
          </section>

          <section aria-labelledby="club-announcements-heading" className="mb-5">
            <h2 id="club-announcements-heading" className="h4 mb-3">
              {t('club.announcements', { count: announcements.length })}
            </h2>

            {announcements.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                {t('club.noAnnouncements')}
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
                      <Card as="article" className="h-100 shadow-sm card-hover">
                        <Card.Body className="d-flex flex-column">
                          <div className="d-flex flex-wrap gap-2 mb-2">
                            {item.campus_name ? (
                              <Badge {...badgeProps}>{item.campus_name}</Badge>
                            ) : (
                              <Badge bg="secondary">
                                {t('common.allCampuses')}
                              </Badge>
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
                            <strong>{t('announcements.posted')}</strong>{' '}
                            <time dateTime={item.created_at}>
                              {formatShortDate(
                                item.created_at,
                                locale,
                                t('common.recently')
                              )}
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
                            {t('announcements.read')}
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
              {t('club.albums', { count: albums.length })}
            </h2>

            {albums.length === 0 ? (
              <Alert variant="light" className="border" role="status">
                {t('club.noAlbums')}
              </Alert>
            ) : (
              <Row xs={1} md={2} lg={3} className="g-4">
                {albums.map((album) => (
                  <Col key={album.id}>
                    <Card
                      as="article"
                      className="h-100 shadow-sm overflow-hidden card-hover"
                    >
                      {album.cover_photo_path && (
                        <div className="ratio ratio-16x9 bg-light">
                          <img
                            src={album.cover_photo_path}
                            alt={album.title}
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
                            {t('common.photosCount', {
                              count: album.photo_count,
                            })}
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
                            {t('club.linkedEvent')} {album.post_title}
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
                          {t('club.viewAlbum')}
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
