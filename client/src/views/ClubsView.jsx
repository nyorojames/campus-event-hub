import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import FilterBar from '../components/FilterBar.jsx';

// Clubs page, with a campus filter
export default function ClubsView() {
  const { t } = useLanguage();
  // The campus filter is in the URL: /clubs?campus=canik
  const [searchParams] = useSearchParams();
  const selectedCampus = searchParams.get('campus') || '';
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load clubs again when the campus filter changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    async function loadClubs() {
      const url = selectedCampus
        ? `/api/clubs?campus=${encodeURIComponent(selectedCampus)}`
        : '/api/clubs';

      try {
        const res = await apiFetch(url);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setClubs(data.clubs || []);
      } catch (err) {
        if (!cancelled) setError(err.message || t('clubs.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadClubs();
    return () => {
      cancelled = true;
    };
  }, [selectedCampus, t]);

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-1">{t('clubs.title')}</h1>
        <p className="text-muted mb-0">{t('clubs.subtitle')}</p>
      </div>

      <FilterBar
        label={t('clubs.filterAria')}
        campusLabel={t('clubs.campusAria')}
        showCategory={false}
      />

      {/* Loading → error → no clubs → the club cards */}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>{t('clubs.loading')}</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="light" className="border" role="status">
          {t('clubs.empty')}
        </Alert>
      )}

      {!loading && !error && clubs.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {clubs.map((club) => {
            const badgeProps = getCampusBadgeProps(club.campus_slug);

            return (
              <Col key={club.id}>
                <Card as="article" className="h-100 shadow-sm card-hover">
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <Card.Title as="h2" className="h5 mb-0">
                        <Link
                          to={`/clubs/${club.slug}`}
                          className="text-decoration-none text-dark"
                        >
                          {club.name}
                        </Link>
                      </Card.Title>
                      <Badge {...badgeProps} className="flex-shrink-0">
                        {club.campus_name}
                      </Badge>
                    </div>

                    <Card.Text className="text-muted flex-grow-1 mb-0">
                      {club.description || t('clubs.noDescription')}
                    </Card.Text>
                  </Card.Body>

                  <Card.Footer
                    as="footer"
                    className="bg-transparent border-top-0 pt-0 pb-3 px-3 d-flex flex-wrap gap-2"
                  >
                    <Link
                      to={`/clubs/${club.slug}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      {t('clubs.viewClub')}
                      <span className="visually-hidden"> — {club.name}</span>
                    </Link>
                    {club.instagram_url && (
                      <a
                        href={club.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-outline-secondary"
                      >
                        Instagram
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
                        className="btn btn-sm btn-outline-success"
                      >
                        WhatsApp
                        <span className="visually-hidden">
                          {' '}
                          — {club.name} {t('event.opensNewTab')}
                        </span>
                      </a>
                    )}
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
