import { useEffect, useState } from 'react';
import { Alert, Badge, ListGroup, Spinner } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import CreatePostForm from '../components/rep/CreatePostForm.jsx';

export default function RepPanelView() {
  const [clubs, setClubs] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [clubsRes, campusesRes, categoriesRes] = await Promise.all([
          apiFetch('/api/rep/clubs'),
          apiFetch('/api/campuses'),
          apiFetch('/api/categories'),
        ]);
        const [clubsData, campusesData, categoriesData] = await Promise.all([
          clubsRes.json(),
          campusesRes.json(),
          categoriesRes.json(),
        ]);

        if (!clubsRes.ok) {
          throw new Error(clubsData.error || `HTTP ${clubsRes.status}`);
        }
        if (!cancelled) {
          setClubs(clubsData.clubs || []);
          setCampuses(campusesData.campuses || []);
          setCategories(categoriesData.categories || []);
          setRole(clubsData.role || '');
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

    loadData();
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
        <>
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

          <CreatePostForm
            clubs={clubs}
            campuses={campuses}
            categories={categories}
          />
        </>
      )}
    </div>
  );
}
