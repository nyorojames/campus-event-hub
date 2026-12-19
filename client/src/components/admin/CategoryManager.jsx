import { useState } from 'react';
import { Alert, Button, Form, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Admin "Kategoriler" page: add, rename and delete event categories.
// Adding is the small form at the top; renaming happens inside the row.
const ENDPOINT = '/api/admin/categories';

export default function CategoryManager({ items, onChanged }) {
  const { t } = useLanguage();
  // The "add" form at the top
  const [newName, setNewName] = useState('');
  // The row being renamed (null = none) and its typed name
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // One helper for add / rename / delete. Returns true when it worked.
  async function runRequest(url, options, successText) {
    setError('');
    setSuccess('');
    setBusy(true);

    try {
      const res = await apiFetch(url, options);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return false;
      }

      setSuccess(successText(data));
      await onChanged();
      return true;
    } catch {
      setError(t('app.serverError'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Add (POST)
  async function handleAdd(e) {
    e.preventDefault();
    const ok = await runRequest(
      ENDPOINT,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      },
      (data) => t('admin.structure.category.created', { name: data.category?.name || newName })
    );
    if (ok) setNewName('');
  }

  // Rename (PUT) the row being edited
  async function handleRename(e) {
    e.preventDefault();
    const ok = await runRequest(
      `${ENDPOINT}/${editingId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName }),
      },
      (data) => t('admin.structure.category.updated', { name: data.category?.name || editName })
    );
    if (ok) setEditingId(null);
  }

  // Delete after a confirm box; its posts stay, just without a category
  function handleDelete(item) {
    if (!window.confirm(t('admin.structure.category.confirmDelete', { name: item.name }))) {
      return;
    }
    runRequest(`${ENDPOINT}/${item.id}`, { method: 'DELETE' }, () =>
      t('admin.structure.category.deleted', { name: item.name })
    );
  }

  function startRename(item) {
    setError('');
    setSuccess('');
    setEditingId(item.id);
    setEditName(item.name);
  }

  return (
    <div>
      {/* Add a category: one field and a button */}
      <Form onSubmit={handleAdd} className="d-flex flex-wrap gap-2 mb-3">
        <Form.Control
          type="text"
          style={{ maxWidth: '320px' }}
          required
          minLength={2}
          maxLength={100}
          placeholder={t('admin.structure.category.newPlaceholder')}
          aria-label={t('admin.structure.category.newPlaceholder')}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Button type="submit" variant="primary" disabled={busy}>
          {t('admin.structure.category.addBtn')}
        </Button>
      </Form>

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

      {/* The list; the row being renamed shows a field instead of the name */}
      <Table hover className="align-middle bg-white border">
        <thead>
          <tr>
            <th scope="col">{t('common.name')}</th>
            <th scope="col">
              <span className="visually-hidden">{t('common.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={2} className="text-center text-muted py-3">
                {t('admin.structure.category.empty')}
              </td>
            </tr>
          )}
          {items.map((item) =>
            editingId === item.id ? (
              <tr key={item.id}>
                <td colSpan={2}>
                  <Form onSubmit={handleRename} className="d-flex flex-wrap gap-2">
                    <Form.Control
                      type="text"
                      size="sm"
                      style={{ maxWidth: '320px' }}
                      required
                      minLength={2}
                      maxLength={100}
                      autoFocus
                      aria-label={t('admin.structure.category.renameLabel', { name: item.name })}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <Button type="submit" size="sm" variant="primary" disabled={busy}>
                      {t('common.save')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                    >
                      {t('common.cancel')}
                    </Button>
                  </Form>
                </td>
              </tr>
            ) : (
              <tr key={item.id}>
                <th scope="row" className="fw-semibold">
                  {item.name}
                </th>
                <td className="text-end text-nowrap">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    className="me-2"
                    disabled={busy}
                    onClick={() => startRename(item)}
                  >
                    {t('admin.structure.category.rename')}
                    <span className="visually-hidden"> {item.name}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-danger"
                    disabled={busy}
                    onClick={() => handleDelete(item)}
                  >
                    {t('common.delete')}
                    <span className="visually-hidden"> {item.name}</span>
                  </Button>
                </td>
              </tr>
            )
          )}
        </tbody>
      </Table>
    </div>
  );
}
