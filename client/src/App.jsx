import { useEffect, useState } from 'react';
import { Container, Nav, Navbar, Alert, Spinner } from 'react-bootstrap';
import { Link, Route, Routes } from 'react-router-dom';

function HomePage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Ignore state updates if the component unmounts before fetch finishes
    let cancelled = false;

    async function checkHealth() {
      try {
        // Relative /api URL goes to Vite first, which proxies it to Express
        const res = await fetch('/api/health');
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

function PlaceholderPage({ title }) {
  return (
    <div>
      <h1 className="mb-3">{title}</h1>
      <p className="text-muted">This page will be built in a later day.</p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Navbar bg="dark" variant="dark" expand="md" className="mb-4">
        <Container>
          <Navbar.Brand as={Link} to="/">
            Campus Event Hub
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="me-auto">
              <Nav.Link as={Link} to="/">
                Events
              </Nav.Link>
              <Nav.Link as={Link} to="/announcements">
                Announcements
              </Nav.Link>
              <Nav.Link as={Link} to="/clubs">
                Clubs
              </Nav.Link>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <Container as="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/announcements"
            element={<PlaceholderPage title="Announcements" />}
          />
          <Route
            path="/clubs"
            element={<PlaceholderPage title="Clubs" />}
          />
        </Routes>
      </Container>
    </>
  );
}
