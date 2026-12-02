import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

function formatPublishedDate(value, locale, fallback) {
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

export default function AnnouncementDetailView() {
  const { slug } = useParams();
  const { locale, t } = useLanguage();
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
          `/api/announcements/${encodeURIComponent(slug || '')}`
        );
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setAnnouncement(data.announcement || null);
      } catch (err) {
        if (!cancelled) setError(err.message || t('announcement.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAnnouncement();
    return () => {
      cancelled = true;
    };
  }, [slug, t]);

  const badgeProps = announcement?.campus_slug
    ? getCampusBadgeProps(announcement.campus_slug)
    : null;
  const paragraphs = announcement ? splitParagraphs(announcement.body) : [];
  const hasSocialLinks = Boolean(
    announcement?.club_instagram_url || announcement?.club_whatsapp_url
  );

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        <Link to="/announcements" className="text-decoration-none">
          &larr; {t('announcement.back')}
        </Link>
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('announcement.loading')}</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">{t('announcement.notFoundTitle')}</h1>
          <p className="mb-3">{t('announcement.notFoundBody')}</p>
          <Link to="/announcements" className="btn btn-primary btn-sm">
            {t('announcement.browse')}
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
                  <Badge bg="secondary">{t('common.allCampuses')}</Badge>
                )}
                {announcement.category_name && (
                  <Badge bg="light" text="dark" className="border">
                    {announcement.category_name}
                  </Badge>
                )}
                <Badge bg="info" text="dark">
                  {t('announcement.badge')}
                </Badge>
              </div>

              <h1 className="mb-3">{announcement.title}</h1>

              <Card className="mb-4">
                <Card.Body>
                  <dl className="row mb-0">
                    <dt className="col-sm-3 text-muted">
                      {t('announcement.published')}
                    </dt>
                    <dd className="col-sm-9">
                      {announcement.created_at ? (
                        <time dateTime={announcement.created_at}>
                          {formatPublishedDate(
                            announcement.created_at,
                            locale,
                            t('common.dateUnavailable')
                          )}
                        </time>
                      ) : (
                        t('common.dateUnavailable')
                      )}
                    </dd>

                    <dt className="col-sm-3 text-muted">
                      {t('common.campus')}
                    </dt>
                    <dd className="col-sm-9">
                      {announcement.campus_name || t('common.allCampuses')}
                    </dd>

                    <dt className="col-sm-3 text-muted">
                      {t('common.category')}
                    </dt>
                    <dd className="col-sm-9">
                      {announcement.category_name || t('common.general')}
                    </dd>

                    <dt className="col-sm-3 text-muted mb-sm-0">
                      {t('announcement.club')}
                    </dt>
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
                  {t('announcement.details')}
                </h2>
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p className="text-muted">{t('announcement.noBody')}</p>
                )}
              </section>
            </article>
          </Col>

          <Col lg={4}>
            <aside aria-label={t('event.hostClubAria')}>
              <Card className="shadow-sm">
                <Card.Body>
                  <div className="text-uppercase text-muted small fw-semibold mb-1">
                    {t('announcement.postedByLabel')}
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
                      {t('event.viewClub')}
                    </Link>

                    {announcement.club_instagram_url && (
                      <a
                        href={announcement.club_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-secondary btn-sm"
                      >
                        {t('event.followInstagram')}
                        <span className="visually-hidden">
                          {' '}
                          — {announcement.club_name} {t('event.opensNewTab')}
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
                        {t('event.joinWhatsapp')}
                        <span className="visually-hidden">
                          {' '}
                          — {announcement.club_name} {t('event.opensNewTab')}
                        </span>
                      </a>
                    )}
                  </div>

                  <p className="text-muted small mt-3 mb-0">
                    {hasSocialLinks
                      ? t('announcement.socialHint')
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
