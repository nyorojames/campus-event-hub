import { useEffect, useState } from 'react';
import { Alert, Badge, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

function formatAlbumDate(value, locale, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(locale, { dateStyle: 'long' });
}

export default function AlbumDetailView() {
  const { slug } = useParams();
  const { locale, t } = useLanguage();
  const [album, setAlbum] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadAlbum() {
      setLoading(true);
      setNotFound(false);
      setError('');
      setAlbum(null);
      setPhotos([]);

      try {
        const res = await apiFetch(
          `/api/albums/${encodeURIComponent(slug || '')}`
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
          setAlbum(data.album || null);
          setPhotos(data.photos || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || t('album.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAlbum();
    return () => {
      cancelled = true;
    };
  }, [slug, t]);

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        {album ? (
          <Link
            to={`/clubs/${album.club_slug}`}
            className="text-decoration-none"
          >
            &larr; {t('album.backToClub', { clubName: album.club_name })}
          </Link>
        ) : (
          <Link to="/clubs" className="text-decoration-none">
            &larr; {t('album.backToClubs')}
          </Link>
        )}
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('album.loading')}</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">{t('album.notFoundTitle')}</h1>
          <p className="mb-3">{t('album.notFoundBody')}</p>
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

      {!loading && !notFound && !error && album && (
        <div>
          <div className="mb-4">
            <h1 className="mb-2">{album.title}</h1>
            <div className="d-flex flex-wrap align-items-center gap-2 text-muted small">
              <span>
                {t('album.by')}{' '}
                <Link
                  to={`/clubs/${album.club_slug}`}
                  className="text-decoration-none fw-semibold"
                >
                  {album.club_name}
                </Link>
              </span>
              {album.post_slug && album.post_title && (
                <span>
                  &middot; {t('club.linkedEvent')}{' '}
                  <Link
                    to={`/events/${album.post_slug}`}
                    className="text-decoration-none"
                  >
                    {album.post_title}
                  </Link>
                </span>
              )}
              <Badge bg="secondary">
                {t('common.photosCount', { count: photos.length })}
              </Badge>
              {album.created_at && (
                <span>
                  &middot;{' '}
                  <time dateTime={album.created_at}>
                    {formatAlbumDate(
                      album.created_at,
                      locale,
                      t('common.dateUnavailable')
                    )}
                  </time>
                </span>
              )}
            </div>
          </div>

          {photos.length === 0 ? (
            <Alert variant="light" className="border" role="status">
              {t('album.noPhotos')}
            </Alert>
          ) : (
            <Row xs={1} sm={2} lg={3} className="g-4">
              {photos.map((photo, idx) => (
                <Col key={photo.id}>
                  <figure className="card h-100 shadow-sm mb-0 overflow-hidden">
                    <div className="ratio ratio-4x3 bg-light">
                      <img
                        src={photo.path}
                        alt={photo.caption || `${album.title} — ${idx + 1}`}
                        width={600}
                        height={450}
                        loading={idx === 0 ? undefined : 'lazy'}
                        className="w-100 h-100 object-fit-cover"
                      />
                    </div>
                    {photo.caption && (
                      <figcaption className="card-body py-2 px-3 small text-muted">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                </Col>
              ))}
            </Row>
          )}
        </div>
      )}
    </div>
  );
}
