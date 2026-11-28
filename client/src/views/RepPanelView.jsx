import { useEffect, useState } from 'react';
import { Alert, Badge, ListGroup, Spinner } from 'react-bootstrap';

export default function RepPanelView() {
  const [clubs, setClubs] = useState([]);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadClubs() {
      try {
        const res = await fetch('/api/rep/clubs', {
          credentials: 'include',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setClubs(data.clubs || []);
          setRole(data.role || '');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load managed clubs');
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
  }, []);

  return (
    <div>
      <h1 className="mb-2">Club Panel</h1>
      <p className="text-muted mb-4">
        {role === 'admin'
          ? 'Viewing all clubs as an administrator.'
          : 'Clubs assigned to your account.'}
      </p>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner animation="border" size="sm" role="status" />
          <span>Loading clubs...</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="info">
          No clubs are assigned to your account yet.
        </Alert>
      )}

      {!loading && !error && clubs.length > 0 && (
        <ListGroup>
          {clubs.map((club) => (
            <ListGroup.Item
              key={club.id}
              className="d-flex justify-content-between align-items-center"
            >
              <div>
                <strong>{club.name}</strong>
                <div className="text-muted small">/{club.slug}</div>
              </div>
              <Badge bg={club.is_active ? 'success' : 'secondary'}>
                {club.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </div>
  );
}
