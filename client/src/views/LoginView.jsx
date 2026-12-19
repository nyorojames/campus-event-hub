import { useState } from 'react';
import { Alert, Button, Card, Form, InputGroup } from 'react-bootstrap';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { apiFetch, clearCsrfToken } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// Login page
export default function LoginView({ user, onAuthSuccess }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  // Form fields and form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // After login, go back to the page the user came from.
  // Only our own paths ("/saved"), never another website ("//evil.com").
  const rawFrom = location.state?.from;
  const redirectTo =
    typeof rawFrom === 'string' &&
    rawFrom.startsWith('/') &&
    !rawFrom.startsWith('//')
      ? rawFrom
      : '/';

  // Already logged in? Leave this page
  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  // Send email + password to the server
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('auth.signInFailed'));
        return;
      }

      // Logged in: new session, so get a new CSRF token next time; then tell App who logged in
      clearCsrfToken();
      onAuthSuccess(data.user);
      navigate(redirectTo, { replace: true });
    } catch {
      setError(t('app.serverError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto shadow-sm" style={{ maxWidth: '420px' }}>
      <Card.Body className="p-4">
        <h1 className="h3 mb-3">{t('auth.signIn')}</h1>

        {/* Error from the server, e.g. wrong password */}
        {error && (
          <Alert variant="danger" role="alert" aria-live="assertive">
            {error}
          </Alert>
        )}

        <Form method="post" onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="login-email">
            <Form.Label>{t('auth.email')}</Form.Label>
            <Form.Control
              type="email"
              name="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="login-password">
            <Form.Label>{t('auth.password')}</Form.Label>
            <InputGroup>
              <Form.Control
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="button"
                variant="outline-secondary"
                aria-pressed={showPassword}
                aria-label={
                  showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                }
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? t('auth.hide') : t('auth.show')}
              </Button>
            </InputGroup>
          </Form.Group>

          <Form.Check
            type="checkbox"
            id="login-remember"
            name="rememberMe"
            label={t('auth.rememberMe')}
            className="mb-3"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-100"
            disabled={submitting}
          >
            {submitting ? t('auth.signingIn') : t('auth.signIn')}
          </Button>
        </Form>

        <p className="text-muted small mt-3 mb-0 text-center">
          {t('auth.newHere')}{' '}
          <Link to="/register">{t('auth.createAccountLink')}</Link>
        </p>
      </Card.Body>
    </Card>
  );
}
