import { useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Admin "Kategoriler" tab: add, rename and delete event categories
const ENDPOINT = '/api/admin/categories';

export default function CategoryManager({ items, onChanged }) {
  const { t } = useLanguage();
  const nameInputRef = useRef(null);

  // editingId = the category being renamed (null = the form adds a new one)
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Empty the form and leave edit mode
  function resetForm() {
    setEditingId(null);
    setName('');
  }

  // Fill the form with this category to rename it
  function startEdit(item) {
    setError('');
    setSuccess('');
    setEditingId(item.id);
    setName(item.name);
    nameInputRef.current?.focus();
  }

  // Add (POST) or rename (PUT) a category
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const isEditing = editingId !== null;
    const url = isEditing ? `${ENDPOINT}/${editingId}` : ENDPOINT;
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return;
      }

      const savedName = data.category?.name || name;
      resetForm();
      setSuccess(
        t(isEditing ? 'admin.structure.category.updated' : 'admin.structure.category.created', {
          name: savedName,
        })
      );
      await onChanged();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setSubmitting(false);
    }
  }

  // Delete a category after a confirm box; its posts keep working without a category
  async function handleDelete(item) {
    setError('');
    setSuccess('');
    setBusyId(item.id);

    try {
      const res = await apiFetch(`${ENDPOINT}/${item.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return;
      }

      if (editingId === item.id) {
        resetForm();
      }
      setSuccess(t('admin.structure.category.deleted', { name: item.name }));
      await onChanged();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyId(null);
    }
  }

  const headingId = 'category-form-heading';
  const captionId = 'category-table-caption';

  return (
    <div>
      {/* Error / success messages */}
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
            {editingId !== null
              ? t('admin.structure.category.editTitle')
              : t('admin.structure.category.addTitle')}
          </h2>

          <Form
            method="post"
            aria-labelledby={headingId}
            onSubmit={handleSubmit}
          >
            <Row className="g-3 align-items-end">
              <Col md={8}>
                <Form.Group controlId="category-name">
                  <Form.Label>{t('common.name')}</Form.Label>
                  <Form.Control
                    ref={nameInputRef}
                    type="text"
                    name="name"
                    required
                    minLength={2}
                    maxLength={100}
                    enterKeyHint="done"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={4} className="d-flex flex-wrap gap-2">
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting
                    ? t('common.saving')
                    : editingId !== null
                      ? t('admin.structure.saveChanges')
                      : t('admin.structure.category.addBtn')}
                </Button>
                {editingId !== null && (
                  <Button
                    type="button"
                    variant="outline-secondary"
                    onClick={resetForm}
                    disabled={submitting}
                  >
                    {t('common.cancel')}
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
        {/* The list of categories */}
        <Table bordered hover size="sm" className="align-middle mb-0">
          <caption id={captionId} className="visually-hidden">
            {t('admin.structure.category.title')}
          </caption>
          <thead className="table-light">
            <tr>
              <th scope="col">{t('common.name')}</th>
              <th scope="col">{t('common.slug')}</th>
              <th scope="col" className="text-end">
                {t('common.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center text-muted py-3">
                  {t('admin.structure.category.empty')}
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
                    {t('common.edit')}
                    <span className="visually-hidden"> {item.name}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-danger"
                    onClick={() => handleDelete(item)}
                    disabled={busyId === item.id}
                  >
                    {busyId === item.id
                      ? t('common.deleting')
                      : t('common.delete')}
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
