import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

const SLUG_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*';

export default function ClubsManager({ clubs, campuses, users, onChanged }) {
  const nameInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [campusId, setCampusId] = useState('');
  const [description, setDescription] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [busyClubId, setBusyClubId] = useState(null);
  const [busyRepKey, setBusyRepKey] = useState('');
  const [selectedRepByClub, setSelectedRepByClub] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Keep a valid default campus selected for new clubs when campuses load or change
  useEffect(() => {
    if (editingId !== null) return;
    if (campuses.length === 0) {
      setCampusId('');
      return;
    }
    const stillValid = campuses.some((c) => String(c.id) === campusId);
    if (!stillValid) {
      setCampusId(String(campuses[0].id));
    }
  }, [campuses, campusId, editingId]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setCampusId(campuses[0] ? String(campuses[0].id) : '');
    setDescription('');
    setInstagramUrl('');
    setWhatsappUrl('');
    setIsActive(true);
  }

  function startEdit(club) {
    setError('');
    setSuccess('');
    setEditingId(club.id);
    setName(club.name);
    setSlug(club.slug);
    setCampusId(String(club.campus_id));
    setDescription(club.description || '');
    setInstagramUrl(club.instagram_url || '');
    setWhatsappUrl(club.whatsapp_url || '');
    setIsActive(Boolean(club.is_active));
    nameInputRef.current?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const isEditing = editingId !== null;
    const url = isEditing ? `/api/admin/clubs/${editingId}` : '/api/admin/clubs';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const payload = {
        name,
        slug,
        campusId: Number(campusId),
        description,
        instagramUrl,
        whatsappUrl,
        ...(isEditing ? { isActive } : {}),
      };

      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not save club');
        return;
      }

      const savedName = data.club?.name || name;
      resetForm();
      setSuccess(
        isEditing ? `Club "${savedName}" updated.` : `Club "${savedName}" created.`
      );
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(club) {
    setError('');
    setSuccess('');
    setBusyClubId(club.id);

    try {
      const nextActive = !club.is_active;
      const res = await apiFetch(`/api/admin/clubs/${club.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not update club status');
        return;
      }

      setSuccess(
        `Club "${club.name}" is now ${nextActive ? 'active' : 'inactive'}.`
      );
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyClubId(null);
    }
  }

  async function handleDeleteClub(club) {
    setError('');
    setSuccess('');
    setBusyClubId(club.id);

    try {
      const res = await apiFetch(`/api/admin/clubs/${club.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not delete club');
        return;
      }

      if (editingId === club.id) {
        resetForm();
      }
      setSuccess(`Club "${club.name}" deleted.`);
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyClubId(null);
    }
  }

  async function handleAssignRep(club) {
    const userId = selectedRepByClub[club.id];
    if (!userId) return;

    setError('');
    setSuccess('');
    setBusyRepKey(`assign-${club.id}`);

    try {
      const res = await apiFetch(`/api/admin/clubs/${club.id}/reps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: Number(userId) }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not assign club representative');
        return;
      }

      setSelectedRepByClub((prev) => ({ ...prev, [club.id]: '' }));
      setSuccess(
        `Assigned ${data.rep?.name || 'user'} as a representative of "${club.name}".`
      );
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyRepKey('');
    }
  }

  async function handleRemoveRep(club, rep) {
    setError('');
    setSuccess('');
    setBusyRepKey(`remove-${club.id}-${rep.id}`);

    try {
      const res = await apiFetch(`/api/admin/clubs/${club.id}/reps/${rep.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not remove club representative');
        return;
      }

      setSuccess(`Removed ${rep.name} from "${club.name}".`);
      await onChanged();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyRepKey('');
    }
  }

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
          <h2 id="club-form-heading" className="h5 mb-3">
            {editingId !== null ? 'Edit Club' : 'Add Club'}
          </h2>

          <Form
            method="post"
            aria-labelledby="club-form-heading"
            onSubmit={handleSubmit}
          >
            <Row className="g-3">
              <Col md={5}>
                <Form.Group controlId="club-name">
                  <Form.Label>Club name</Form.Label>
                  <Form.Control
                    ref={nameInputRef}
                    type="text"
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    enterKeyHint="next"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group controlId="club-slug">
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
                    enterKeyHint="next"
                    aria-describedby="club-slug-help"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  />
                  <Form.Text id="club-slug-help" muted>
                    Lowercase letters, numbers, and hyphens.
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group controlId="club-campus">
                  <Form.Label>Campus</Form.Label>
                  <Form.Select
                    name="campusId"
                    required
                    value={campusId}
                    onChange={(e) => setCampusId(e.target.value)}
                  >
                    {campuses.length === 0 && (
                      <option value="">No campuses available</option>
                    )}
                    {campuses.map((campus) => (
                      <option key={campus.id} value={campus.id}>
                        {campus.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12}>
                <Form.Group controlId="club-description">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    name="description"
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="club-instagram">
                  <Form.Label>Instagram URL</Form.Label>
                  <Form.Control
                    type="url"
                    name="instagramUrl"
                    placeholder="https://instagram.com/..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="club-whatsapp">
                  <Form.Label>WhatsApp URL</Form.Label>
                  <Form.Control
                    type="url"
                    name="whatsappUrl"
                    placeholder="https://chat.whatsapp.com/..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="done"
                    value={whatsappUrl}
                    onChange={(e) => setWhatsappUrl(e.target.value)}
                  />
                </Form.Group>
              </Col>

              {editingId !== null && (
                <Col xs={12}>
                  <Form.Check
                    type="checkbox"
                    id="club-active"
                    name="isActive"
                    label="Active (visible on public /clubs page)"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                </Col>
              )}

              <Col xs={12} className="d-flex gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting || campuses.length === 0}
                >
                  {submitting
                    ? 'Saving...'
                    : editingId !== null
                      ? 'Save changes'
                      : 'Add Club'}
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

      <div className="d-flex flex-column gap-3">
        {clubs.length === 0 && (
          <Alert variant="info">No clubs created yet.</Alert>
        )}

        {clubs.map((club) => {
          const reps = club.reps || [];
          const assignedIds = new Set(reps.map((r) => r.id));
          const availableUsers = users.filter((u) => !assignedIds.has(u.id));
          const selectedUserId = selectedRepByClub[club.id] || '';
          const clubBusy = busyClubId === club.id;

          return (
            <Card key={club.id} as="article" className="shadow-sm">
              <Card.Body>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <h3 className="h5 mb-0">{club.name}</h3>
                      <Badge bg="info" text="dark">
                        {club.campus_name}
                      </Badge>
                      <Badge bg={club.is_active ? 'success' : 'secondary'}>
                        {club.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <div className="text-muted small">/{club.slug}</div>
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      onClick={() => startEdit(club)}
                      disabled={clubBusy}
                    >
                      Edit<span className="visually-hidden"> {club.name}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        club.is_active ? 'outline-warning' : 'outline-success'
                      }
                      onClick={() => handleToggleStatus(club)}
                      disabled={clubBusy}
                    >
                      {club.is_active ? 'Deactivate' : 'Activate'}
                      <span className="visually-hidden"> {club.name}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-danger"
                      onClick={() => handleDeleteClub(club)}
                      disabled={clubBusy}
                    >
                      Delete<span className="visually-hidden"> {club.name}</span>
                    </Button>
                  </div>
                </div>

                {club.description && (
                  <p className="text-muted small mb-3">{club.description}</p>
                )}

                <div className="border-top pt-3">
                  <div className="small fw-semibold mb-2">
                    Club Representatives
                  </div>

                  {reps.length === 0 ? (
                    <p className="text-muted small mb-2">
                      No representatives assigned yet.
                    </p>
                  ) : (
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      {reps.map((rep) => {
                        const repKey = `remove-${club.id}-${rep.id}`;
                        return (
                          <div
                            key={rep.id}
                            className="border rounded px-2 py-1 bg-light d-inline-flex align-items-center gap-2 small"
                          >
                            <span>
                              {rep.name}{' '}
                              <span className="text-muted">({rep.role})</span>
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-danger"
                              className="py-0 px-1"
                              onClick={() => handleRemoveRep(club, rep)}
                              disabled={busyRepKey === repKey}
                            >
                              Remove
                              <span className="visually-hidden">
                                {' '}
                                {rep.name} from {club.name}
                              </span>
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    <Form.Select
                      size="sm"
                      style={{ maxWidth: '360px' }}
                      aria-label={`Select user to assign to ${club.name}`}
                      value={selectedUserId}
                      onChange={(e) =>
                        setSelectedRepByClub((prev) => ({
                          ...prev,
                          [club.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select a user to assign...</option>
                      {availableUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email}) — {u.role}
                        </option>
                      ))}
                    </Form.Select>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline-primary"
                      disabled={
                        !selectedUserId || busyRepKey === `assign-${club.id}`
                      }
                      onClick={() => handleAssignRep(club)}
                    >
                      {busyRepKey === `assign-${club.id}`
                        ? 'Assigning...'
                        : 'Assign rep'}
                      <span className="visually-hidden"> to {club.name}</span>
                    </Button>
                  </div>
                </div>
              </Card.Body>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
