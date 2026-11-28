import { useEffect, useState } from 'react';
import { Alert, Card, Col, Row, Spinner } from 'react-bootstrap';

const STAT_LABELS = [
  { key: 'campuses', label: 'Campuses' },
  { key: 'categories', label: 'Categories' },
  { key: 'clubs', label: 'Clubs' },
  { key: 'users', label: 'Users' },
  { key: 'pending_posts', label: 'Pending Posts' },
];

export default function AdminView() {
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      try {
        const res = await fetch('/api/admin/overview', {
          credentials: 'include',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setCounts(data.counts);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load admin overview');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOverview();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h1 className="mb-2">Admin Panel</h1>
      <p className="text-muted mb-4">
        System overview (full management tools will be added in later days).
      </p>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner animation="border" size="sm" role="status" />
          <span>Loading overview...</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && counts && (
        <Row className="g-3">
          {STAT_LABELS.map(({ key, label }) => (
            <Col key={key} xs={6} md={4} lg={2}>
              <Card className="text-center shadow-sm h-100">
                <Card.Body>
                  <div className="display-6 fw-semibold">
                    {counts[key]}
                  </div>
                  <div className="text-muted small">{label}</div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
