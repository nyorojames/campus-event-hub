import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import FilterBar from '../components/FilterBar.jsx';
import { formatDate, truncateText } from '../utils/format.js';

// Announcements page, with campus and category filters
export default function AnnouncementsView() {
  const { locale, t } = useLanguage();
  // FilterBar writes ?campus= and ?category= into the URL; this page only reads them
  const [searchParams] = useSearchParams();
  const selectedCampus = searchParams.get('campus') || '';
  const selectedCategory = searchParams.get('category') || '';

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load announcements again every time a filter changes
  useEffect(() => {
    let cancelled = false;

    async function loadAnnouncements() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams();
        if (selectedCampus) query.set('campus', selectedCampus);
        if (selectedCategory) query.set('category', selectedCategory);

        const queryString = query.toString();
        const res = await apiFetch(
          queryString
            ? `/api/announcements?${queryString}`
            : '/api/announcements'
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setAnnouncements(data.announcements || []);
      } catch (err) {
        if (!cancelled) setError(err.message || t('announcements.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAnnouncements();
    return () => {
      cancelled = true;
    };
  }, [selectedCampus, selectedCategory, t]);

  const hasActiveFilters = Boolean(selectedCampus || selectedCategory);

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-2">{t('announcements.title')}</h1>
        <p className="text-muted mb-0">{t('announcements.subtitle')}</p>
      </div>

      <FilterBar
        label={t('announcements.filterAria')}
        campusLabel={t('announcements.campusAria')}
      />

      {/* Loading → error → none found → the cards */}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('announcements.loading')}</span>
        </div>
      )}

      {!loading && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && announcements.length === 0 && (
        <Alert variant="light" className="border" role="status">
          <div className="fw-semibold mb-1">
            {t('announcements.emptyTitle')}
          </div>
          <p className="mb-0 text-muted">
            {hasActiveFilters
              ? t('announcements.emptyFiltered')
              : t('announcements.emptyDefault')}
          </p>
        </Alert>
      )}

      {!loading && !error && announcements.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {announcements.map((announcement) => {
            const badgeProps = announcement.campus_slug
              ? getCampusBadgeProps(announcement.campus_slug)
              : null;
            const excerpt = truncateText(announcement.body, 160);

            return (
              <Col key={announcement.id}>
                <Card as="article" className="h-100 shadow-sm card-hover">
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      {announcement.campus_name ? (
                        <Badge {...badgeProps}>
                          {announcement.campus_name}
                        </Badge>
                      ) : (
                        <Badge bg="secondary">{t('common.allCampuses')}</Badge>
                      )}
                      {announcement.category_name && (
                        <Badge bg="light" text="dark" className="border">
                          {announcement.category_name}
                        </Badge>
                      )}
                    </div>

                    <Card.Title as="h2" className="h5 mb-2">
                      <Link
                        to={`/announcements/${announcement.slug}`}
                        className="text-decoration-none text-dark"
                      >
                        {announcement.title}
                      </Link>
                    </Card.Title>

                    <div className="small text-muted mb-2">
                      <div>
                        <strong>{t('announcements.posted')}</strong>{' '}
                        <time dateTime={announcement.created_at}>
                          {formatDate(
                            announcement.created_at,
                            locale,
                            t('common.recently')
                          )}
                        </time>
                      </div>
                      <div>
                        <strong>{t('announcements.by')}</strong>{' '}
                        <Link
                          to={`/clubs/${announcement.club_slug}`}
                          className="text-decoration-none"
                        >
                          {announcement.club_name}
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
                    className="bg-transparent border-top-0 pt-0"
                  >
                    <Link
                      to={`/announcements/${announcement.slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      {t('announcements.read')}
                      <span className="visually-hidden">
                        {' '}
                        — {announcement.title}
                      </span>
                    </Link>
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
