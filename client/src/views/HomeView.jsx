import { useEffect, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';

export default function HomeView() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Ignore state updates if the view unmounts before fetch finishes
    let cancelled = false;

    async function checkHealth() {
      try {
        // Relative /api URL goes to Vite first, which proxies it to Express
        const res = await fetch('/api/health', { credentials: 'include' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!cancelled) {
          setHealth(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not reach backend');
        }
      }
    }

    checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h1 className="mb-3">Campus Event Hub</h1>
      <p className="text-muted">
        Upcoming campus events will appear here soon.
      </p>

      {error && (
        <Alert variant="danger">Backend check failed: {error}</Alert>
      )}

      {!error && !health && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner animation="border" size="sm" />
          <span>Checking database connection...</span>
        </div>
      )}

      {health && (
        <Alert variant="success">
          <strong>Database connected!</strong> PostgreSQL time:{' '}
          <code>{health.time}</code>
        </Alert>
      )}
    </div>
  );
}
