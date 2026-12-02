import { Alert, Spinner } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// UX guard only — real security is always enforced by Express middleware
export default function ProtectedRoute({
  user,
  authLoading,
  allowedRoles,
  children,
}) {
  const { t } = useLanguage();

  // Wait for /api/me on page refresh so logged-in users aren't kicked to /login
  if (authLoading) {
    return (
      <div className="d-flex align-items-center gap-2 text-muted">
        <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
        <span>{t('protected.checking')}</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Alert variant="danger" role="alert">
        <Alert.Heading>{t('protected.deniedTitle')}</Alert.Heading>
        <p className="mb-2">{t('protected.deniedBody')}</p>
        <Link to="/" className="alert-link">
          {t('protected.returnEvents')}
        </Link>
      </Alert>
    );
  }

  return children;
}
