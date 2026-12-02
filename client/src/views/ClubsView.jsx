import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';

export default function ClubsView() {
  const [campuses, setCampuses] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadCampuses() {
      try {
        const res = await apiFetch('/api/campuses');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setCampuses(data.campuses || []);
        }
      } catch {
        // Filter bar keeps "All campuses" functional if campus lookup fails
      }
    }

    loadCampuses();
    return () => {
      cancelled = true;
    };
  }, []);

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
        if (!cancelled) {
          setClubs(data.clubs || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load student clubs');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadClubs();
    return () => {
      cancelled = true;
    };
  }, [selectedCampus]);

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-1">Student Clubs</h1>
        <p className="text-muted mb-0">
          Browse active student organizations across Samsun University campuses.
        </p>
      </div>

      <search
        aria-label="Filter student clubs"
        className="bg-white border rounded p-3 mb-4 shadow-sm"
      >
        <div className="form-label fw-semibold mb-2">Campus</div>
        <div
          className="d-flex flex-wrap gap-2"
          role="group"
          aria-label="Filter clubs by campus"
        >
          <Button
            type="button"
            size="sm"
            variant={selectedCampus === '' ? 'dark' : 'outline-dark'}
            aria-pressed={selectedCampus === ''}
            onClick={() => setSelectedCampus('')}
          >
            All Campuses
          </Button>
          {campuses.map((campus) => {
            const isSelected = selectedCampus === campus.slug;
            return (
              <Button
                key={campus.id}
                type="button"
                size="sm"
                variant={isSelected ? 'primary' : 'outline-secondary'}
                aria-pressed={isSelected}
                onClick={() => setSelectedCampus(campus.slug)}
              >
                {campus.name}
              </Button>
            );
          })}
        </div>
      </search>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>Loading clubs...</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="light" className="border" role="status">
          No active clubs found for this campus yet.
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
                      {club.description || 'No description provided yet.'}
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
                      View club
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
                          — {club.name} (opens in a new tab)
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
                          — {club.name} (opens in a new tab)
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
