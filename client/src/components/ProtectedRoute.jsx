import { Alert, Spinner } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// Hides pages from users who may not see them.
// This is only for the screen: the server checks the same rules again.
export default function ProtectedRoute({
  user,
  authLoading,
  allowedRoles,
  children,
}) {
  const { t } = useLanguage();

  // Still asking /api/me? Wait, so a logged-in user is not sent to /login
  if (authLoading) {
    return (
      <div className="d-flex align-items-center gap-2 text-muted">
        <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
        <span>{t('protected.checking')}</span>
      </div>
    );
  }

  // Not logged in → go to the login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Wrong role → "access denied"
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
