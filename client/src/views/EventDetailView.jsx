import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import SaveEventButton from '../components/SaveEventButton.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';

function formatEventDate(value, locale, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString(locale, {
    dateStyle: 'full',
    timeStyle: 'short',
  });
}

function splitParagraphs(text) {
  if (!text) return [];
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
  const { locale, t } = useLanguage();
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
          `/api/events/${encodeURIComponent(slug || '')}`
        );
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setEvent(data.event || null);
      } catch (err) {
        if (!cancelled) setError(err.message || t('event.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEvent();
    return () => {
      cancelled = true;
    };
  }, [slug, t]);

  const badgeProps = event ? getCampusBadgeProps(event.campus_slug) : null;
  const paragraphs = event ? splitParagraphs(event.body) : [];
  const isPast = Boolean(
    event?.starts_at && new Date(event.starts_at).getTime() < Date.now()
  );
  const hasSocialLinks = Boolean(
    event?.club_instagram_url || event?.club_whatsapp_url
  );

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/" className="text-decoration-none">
          &larr; {t('event.back')}
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('event.loading')}</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">{t('event.notFoundTitle')}</h1>
          <p className="mb-3">{t('event.notFoundBody')}</p>
          <Link to="/" className="btn btn-primary btn-sm">
            {t('saved.browseEvents')}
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
                    ? t('common.openToAll')
                    : t('common.membersOnly')}
                </Badge>
                {isPast && <Badge bg="dark">{t('common.pastEvent')}</Badge>}
              </div>

              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                <h1 className="mb-0">{event.title}</h1>
                <SaveEventButton
                  eventId={event.id}
                  eventTitle={event.title}
                  user={user}
                  isSaved={savedEventIds.has(event.id)}
                  onToggle={onToggleSave}
                  label={t('event.saveButton')}
                />
              </div>

              <Card className="mb-4">
                <Card.Body>
                  <dl className="row mb-0">
                    <dt className="col-sm-3 text-muted">
                      {t('event.dateTime')}
                    </dt>
                    <dd className="col-sm-9">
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
                    </dd>

                    <dt className="col-sm-3 text-muted">{t('event.venue')}</dt>
                    <dd className="col-sm-9">
                      {event.venue || t('common.venueTba')}
                    </dd>

                    <dt className="col-sm-3 text-muted">
                      {t('common.campus')}
                    </dt>
                    <dd className="col-sm-9">
                      {event.campus_name || t('common.unspecified')}
                    </dd>

                    <dt className="col-sm-3 text-muted">
                      {t('common.category')}
                    </dt>
                    <dd className="col-sm-9">
                      {event.category_name || t('common.general')}
                    </dd>

                    <dt className="col-sm-3 text-muted mb-sm-0">
                      {t('event.attendance')}
                    </dt>
                    <dd className="col-sm-9 mb-0">
                      {event.open_to_non_members
                        ? t('event.attendanceAll')
                        : t('event.attendanceMembers')}
                    </dd>
                  </dl>
                </Card.Body>
              </Card>

              <section aria-labelledby="event-about-heading">
                <h2 id="event-about-heading" className="h5 mb-3">
                  {t('event.about')}
                </h2>
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p className="text-muted">{t('event.noBody')}</p>
                )}
              </section>
            </article>
          </Col>

          <Col lg={4}>
            <aside aria-label={t('event.hostClubAria')}>
              <Card className="shadow-sm">
                <Card.Body>
                  <div className="text-uppercase text-muted small fw-semibold mb-1">
                    {t('event.hostedByLabel')}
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
                      {t('event.viewClub')}
                    </Link>

                    {event.club_instagram_url && (
                      <a
                        href={event.club_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-secondary btn-sm"
                      >
                        {t('event.followInstagram')}
                        <span className="visually-hidden">
                          {' '}
                          — {event.club_name} {t('event.opensNewTab')}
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
                        {t('event.joinWhatsapp')}
                        <span className="visually-hidden">
                          {' '}
                          — {event.club_name} {t('event.opensNewTab')}
                        </span>
                      </a>
                    )}
                  </div>

                  <p className="text-muted small mt-3 mb-0">
                    {hasSocialLinks
                      ? t('event.socialHint')
                      : t('event.directoryHint')}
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
