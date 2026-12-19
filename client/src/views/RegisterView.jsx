import { useState } from 'react';
import { Alert, Button, Card, Form, InputGroup } from 'react-bootstrap';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiFetch, clearCsrfToken } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// Sign-up page
export default function RegisterView({ user, onAuthSuccess }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  // Form fields and form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go to the home page
  if (user) {
    return <Navigate to="/" replace />;
  }

  // Create the account; the server logs the new user in right away
  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser's normal form submit (which reloads the page)
    setError(""); // clear any old error
    setSubmitting(true); // disable the button so nobody clicks twice
    // apiFetch adds the CSRF token, because this is a POST
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t("auth.registerFailed"));
        return;
      }

      // New session, so get a new CSRF token next time; then tell App who logged in
      clearCsrfToken();
      onAuthSuccess(data.user);
      navigate("/");
    } catch {
      setError(t("app.serverError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto shadow-sm" style={{ maxWidth: '420px' }}>
      <Card.Body className="p-4">
        <h1 className="h3 mb-3">{t('auth.createAccount')}</h1>

        {/* Error from the server, e.g. email already used */}
        {error && (
          <Alert variant="danger" role="alert" aria-live="assertive">
            {error}
          </Alert>
        )}

        <Form method="post" onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="register-name">
            <Form.Label>{t('auth.fullName')}</Form.Label>
            <Form.Control
              type="text"
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              enterKeyHint="next"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="register-email">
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

          <Form.Group className="mb-3" controlId="register-password">
            <Form.Label>{t('auth.password')}</Form.Label>
            <InputGroup>
              <Form.Control
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                aria-describedby="register-password-help"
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
            <Form.Text id="register-password-help" muted>
              {t('auth.passwordHelp')}
            </Form.Text>
          </Form.Group>

          <Button
            type="submit"
            variant="primary"
            className="w-100"
            disabled={submitting}
          >
            {submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
          </Button>
        </Form>

        <p className="text-muted small mt-3 mb-0 text-center">
          {t('auth.haveAccount')}{' '}
          <Link to="/login">{t('auth.signInLink')}</Link>
        </p>
      </Card.Body>
    </Card>
  );
}
