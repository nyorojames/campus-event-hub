import { useState } from 'react';
import { Alert, Button, Card, Form, InputGroup } from 'react-bootstrap';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiFetch, clearCsrfToken } from '../utils/api.js';

export default function RegisterView({ user, onAuthSuccess }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed');
        return;
      }

      clearCsrfToken();
      onAuthSuccess(data.user);
      navigate('/');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto shadow-sm" style={{ maxWidth: '420px' }}>
      <Card.Body className="p-4">
        <h1 className="h3 mb-3">Create account</h1>

        {error && (
          <Alert variant="danger" role="alert" aria-live="assertive">
            {error}
          </Alert>
        )}

        <Form method="post" onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="register-name">
            <Form.Label>Full name</Form.Label>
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
            <Form.Label>Email address</Form.Label>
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
            <Form.Label>Password</Form.Label>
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
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </Button>
            </InputGroup>
            <Form.Text id="register-password-help" muted>
              8 to 72 characters.
            </Form.Text>
          </Form.Group>

          <Button
            type="submit"
            variant="primary"
            className="w-100"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
        </Form>

        <p className="text-muted small mt-3 mb-0 text-center">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </Card.Body>
    </Card>
  );
}
