import { useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

const SLUG_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*';

export default function StructureManager({
  title,
  singular,
  endpoint,
  items,
  onChanged,
}) {
  const prefix = singular.toLowerCase();
  const nameInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
  }

  function startEdit(item) {
    setError('');
    setSuccess('');
    setEditingId(item.id);
    setName(item.name);
    setSlug(item.slug);
    nameInputRef.current?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const isEditing = editingId !== null;
    const url = isEditing ? `${endpoint}/${editingId}` : endpoint;
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Could not save ${prefix}`);
        return;
      }

      const savedName = data[prefix]?.name || name;
      resetForm();
      setSuccess(
        isEditing
          ? `${singular} "${savedName}" updated.`
          : `${singular} "${savedName}" created.`
      );
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    setError('');
    setSuccess('');
    setBusyId(item.id);

    try {
      const res = await apiFetch(`${endpoint}/${item.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Could not delete ${prefix}`);
        return;
      }

      if (editingId === item.id) {
        resetForm();
      }
      setSuccess(`${singular} "${item.name}" deleted.`);
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  const headingId = `${prefix}-form-heading`;
  const slugHelpId = `${prefix}-slug-help`;
  const captionId = `${prefix}-table-caption`;

  return (
    <div>
      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      {success && (
        <Alert variant="success" role="status">
          {success}
        </Alert>
      )}

      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <h2 id={headingId} className="h5 mb-3">
            {editingId !== null ? `Edit ${singular}` : `Add ${singular}`}
          </h2>

          <Form
            method="post"
            aria-labelledby={headingId}
            onSubmit={handleSubmit}
          >
            <Row className="g-3 align-items-start">
              <Col md={5}>
                <Form.Group controlId={`${prefix}-name`}>
                  <Form.Label>Name</Form.Label>
                  <Form.Control
                    ref={nameInputRef}
                    type="text"
                    name="name"
                    required
                    minLength={2}
                    maxLength={100}
                    enterKeyHint="next"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group controlId={`${prefix}-slug`}>
                  <Form.Label>Slug</Form.Label>
                  <Form.Control
                    type="text"
                    name="slug"
                    required
                    minLength={2}
                    maxLength={80}
                    pattern={SLUG_PATTERN}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="done"
                    aria-describedby={slugHelpId}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  />
                  <Form.Text id={slugHelpId} muted>
                    Lowercase letters, numbers, and hyphens (e.g., ballica).
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col md={3} className="d-flex gap-2 mt-md-4 pt-md-2">
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingId !== null
                      ? 'Save changes'
                      : `Add ${singular}`}
                </Button>
                {editingId !== null && (
                  <Button
                    type="button"
                    variant="outline-secondary"
                    onClick={resetForm}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                )}
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-responsive border rounded bg-white"
      >
        <Table bordered hover size="sm" className="align-middle mb-0">
          <caption id={captionId} className="visually-hidden">
            {title} list
          </caption>
          <thead className="table-light">
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Slug</th>
              <th scope="col" className="text-end">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center text-muted py-3">
                  No {title.toLowerCase()} yet.
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id}>
                <th scope="row" className="fw-semibold">
                  {item.name}
                </th>
                <td>
                  <code>{item.slug}</code>
                </td>
                <td className="text-end text-nowrap">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    className="me-2"
                    onClick={() => startEdit(item)}
                    disabled={busyId === item.id}
                  >
                    Edit<span className="visually-hidden"> {item.name}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-danger"
                    onClick={() => handleDelete(item)}
                    disabled={busyId === item.id}
                  >
                    {busyId === item.id ? 'Deleting...' : 'Delete'}
                    <span className="visually-hidden"> {item.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
