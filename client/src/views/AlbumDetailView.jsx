import { useEffect, useState } from 'react';
import { Alert, Badge, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';

function formatAlbumDate(value) {
  if (!value) {
    return 'Date not available';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date not available';
  }
  return date.toLocaleDateString(undefined, {
    dateStyle: 'long',
  });
}

export default function AlbumDetailView() {
  const { slug } = useParams();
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
          `/api/albums/${encodeURIComponent(slug || '')}`,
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
          setAlbum(data.album || null);
          setPhotos(data.photos || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load photo album.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAlbum();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div>
      <nav aria-label="Back navigation" className="mb-3">
        {album ? (
          <Link
            to={`/clubs/${album.club_slug}`}
            className="text-decoration-none"
          >
            &larr; Back to {album.club_name}
          </Link>
        ) : (
          <Link to="/clubs" className="text-decoration-none">
            &larr; Back to student clubs
          </Link>
        )}
      </nav>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>Loading photo album...</span>
        </div>
      )}

      {!loading && notFound && (
        <Alert variant="warning" role="status">
          <h1 className="h4 mb-2">Album not found</h1>
          <p className="mb-3">
            This photo album does not exist or belongs to an inactive club.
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

      {!loading && !notFound && !error && album && (
        <div>
          <div className="mb-4">
            <h1 className="mb-2">{album.title}</h1>
            <div className="d-flex flex-wrap align-items-center gap-2 text-muted small">
              <span>
                By{' '}
                <Link
                  to={`/clubs/${album.club_slug}`}
                  className="text-decoration-none fw-semibold"
                >
                  {album.club_name}
                </Link>
              </span>
              {album.post_slug && album.post_title && (
                <span>
                  &middot; Event:{' '}
                  <Link
                    to={`/events/${album.post_slug}`}
                    className="text-decoration-none"
                  >
                    {album.post_title}
                  </Link>
                </span>
              )}
              <Badge bg="secondary">{photos.length} photo(s)</Badge>
              {album.created_at && (
                <span>
                  &middot;{' '}
                  <time dateTime={album.created_at}>
                    {formatAlbumDate(album.created_at)}
                  </time>
                </span>
              )}
            </div>
          </div>

          {photos.length === 0 ? (
            <Alert variant="light" className="border" role="status">
              No photos have been uploaded to this album yet.
            </Alert>
          ) : (
            <Row xs={1} sm={2} lg={3} className="g-4">
              {photos.map((photo, idx) => (
                <Col key={photo.id}>
                  <figure className="card h-100 shadow-sm mb-0 overflow-hidden">
                    <div className="ratio ratio-4x3 bg-light">
                      <img
                        src={photo.path}
                        alt={photo.caption || `${album.title} — photo ${idx + 1}`}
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
