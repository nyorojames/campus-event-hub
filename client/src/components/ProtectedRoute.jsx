import { Alert, Spinner } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';

// UX guard only — real security is always enforced by Express middleware
export default function ProtectedRoute({
  user,
  authLoading,
  allowedRoles,
  children,
}) {
  // Wait for /api/me on page refresh so logged-in users aren't kicked to /login
  if (authLoading) {
    return (
      <div className="d-flex align-items-center gap-2 text-muted">
        <Spinner animation="border" size="sm" role="status" />
        <span>Checking session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Alert variant="danger" role="alert">
        <Alert.Heading>Access denied</Alert.Heading>
        <p className="mb-2">
          You do not have permission to view this page.
        </p>
        <Link to="/" className="alert-link">
          Return to Events
        </Link>
      </Alert>
    );
  }

  return children;
}
