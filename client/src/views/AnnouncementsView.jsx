import { useEffect, useState } from 'react';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import FilterBar from '../components/FilterBar.jsx';
import AnnouncementCard from '../components/AnnouncementCard.jsx';

// Announcements page, with campus and category filters
export default function AnnouncementsView() {
  const { t } = useLanguage();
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
          {announcements.map((announcement) => (
            <Col key={announcement.id}>
              <AnnouncementCard announcement={announcement} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
