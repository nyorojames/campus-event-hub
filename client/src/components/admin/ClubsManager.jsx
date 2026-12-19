import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Col,
  Form,
  ListGroup,
  Modal,
  Row,
  Table,
} from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Admin "Kulüpler": a table of clubs. "Düzenle" opens one window with the
// club's details, its reps and the delete button.
export default function ClubsManager({ clubs, campuses, users, onChanged }) {
  const { t } = useLanguage();

  // The window: closed, open for a new club (editingId = null) or for one club
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form fields
  const [name, setName] = useState('');
  const [campusId, setCampusId] = useState('');
  const [description, setDescription] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  // The user picked in the "assign rep" dropdown
  const [selectedUserId, setSelectedUserId] = useState('');

  const [busy, setBusy] = useState(false); // a request is running
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // The club open in the window, taken from the latest list so its reps stay current
  const editingClub = clubs.find((c) => c.id === editingId) || null;

  // Open the window with an empty form
  function openNew() {
    setEditingId(null);
    setName('');
    setCampusId(campuses[0] ? String(campuses[0].id) : '');
    setDescription('');
    setInstagramUrl('');
    setWhatsappUrl('');
    setIsActive(true);
    openModal();
  }

  // Open the window filled with this club
  function openEdit(club) {
    setEditingId(club.id);
    setName(club.name);
    setCampusId(String(club.campus_id));
    setDescription(club.description || '');
    setInstagramUrl(club.instagram_url || '');
    setWhatsappUrl(club.whatsapp_url || '');
    setIsActive(Boolean(club.is_active));
    openModal();
  }

  function openModal() {
    setSelectedUserId('');
    setError('');
    setSuccess('');
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setError('');
  }

  // Send one request. On success: show successText, reload the lists and
  // return the server's answer. On failure: show the error and return null.
  async function runRequest(url, options, successText) {
    setError('');
    setSuccess('');
    setBusy(true);

    try {
      const res = await apiFetch(url, options);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return null;
      }

      setSuccess(successText);
      await onChanged();
      return data;
    } catch {
      setError(t('app.serverError'));
      return null;
    } finally {
      setBusy(false);
    }
  }

  // Add (POST) or save (PUT) the club
  async function handleSubmit(e) {
    e.preventDefault();
    const isEditing = editingId !== null;

    const data = await runRequest(
      isEditing ? `/api/admin/clubs/${editingId}` : '/api/admin/clubs',
      {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          campusId: Number(campusId),
          description,
          instagramUrl,
          whatsappUrl,
          ...(isEditing ? { isActive } : {}),
        }),
      },
      t(isEditing ? 'admin.clubs.updatedMsg' : 'admin.clubs.createdMsg', { name })
    );
    if (!data) return;

    if (isEditing) {
      closeModal();
    } else {
      // New club: keep the window open so reps can be assigned right away
      setEditingId(data.club.id);
    }
  }

  // Delete after a confirm box (the server refuses if the club has posts)
  async function handleDelete() {
    if (!window.confirm(t('admin.clubs.confirmDelete', { name: editingClub.name }))) {
      return;
    }

    const data = await runRequest(
      `/api/admin/clubs/${editingClub.id}`,
      { method: 'DELETE' },
      t('admin.clubs.deletedMsg', { name: editingClub.name })
    );
    if (data) closeModal();
  }

  // Make the user picked in the dropdown a rep of this club
  async function handleAssignRep() {
    const picked = users.find((u) => String(u.id) === selectedUserId);
    const data = await runRequest(
      `/api/admin/clubs/${editingClub.id}/reps`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: Number(selectedUserId) }),
      },
      t('admin.clubs.repAssignedMsg', { rep: picked?.name, club: editingClub.name })
    );
    if (data) setSelectedUserId('');
  }

  // Remove a rep from this club
  async function handleRemoveRep(rep) {
    await runRequest(
      `/api/admin/clubs/${editingClub.id}/reps/${rep.id}`,
      { method: 'DELETE' },
      t('admin.clubs.repRemovedMsg', { rep: rep.name, club: editingClub.name })
    );
  }

  // Error / success messages (inside the window while it is open)
  const messages = (
    <>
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
    </>
  );

  // Users who can become a rep: not an admin, not already a rep of this club
  const reps = editingClub?.reps || [];
  const availableUsers = users.filter(
    (u) => u.role !== 'admin' && !reps.some((r) => r.id === u.id)
  );

  return (
    <div>
      {!showModal && messages}

      <Button type="button" className="mb-3" onClick={openNew}>
        {t('admin.clubs.toggleAdd')}
      </Button>

      {clubs.length === 0 ? (
        <Alert variant="info">{t('admin.clubs.empty')}</Alert>
      ) : (
        <Table hover responsive className="align-middle bg-white border">
          <thead>
            <tr>
              <th>{t('admin.clubs.colClub')}</th>
              {/* The reps column is hidden on phones to keep the table narrow */}
              <th className="d-none d-md-table-cell">{t('admin.clubs.colReps')}</th>
              <th>{t('admin.clubs.colStatus')}</th>
              <th>
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {clubs.map((club) => (
              <tr key={club.id}>
                <td>
                  <div className="fw-semibold">{club.name}</div>
                  <div className="small text-muted">{club.campus_name}</div>
                </td>
                <td className="small d-none d-md-table-cell">
                  {club.reps?.length
                    ? club.reps.map((r) => r.name).join(', ')
                    : '—'}
                </td>
                <td>
                  <Badge bg={club.is_active ? 'success' : 'secondary'}>
                    {club.is_active ? t('status.active') : t('status.inactive')}
                  </Badge>
                </td>
                <td className="text-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-primary"
                    onClick={() => openEdit(club)}
                  >
                    {t('common.edit')}
                    <span className="visually-hidden"> {club.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {/* The add / edit window */}
      <Modal show={showModal} onHide={closeModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title as="h2" className="h5" id="club-modal-title">
            {editingClub ? editingClub.name : t('admin.clubs.add')}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {messages}

          <Form aria-labelledby="club-modal-title" onSubmit={handleSubmit}>
            <Row className="g-3">
              <Col md={7}>
                <Form.Group controlId="club-name">
                  <Form.Label>{t('admin.clubs.nameLabel')}</Form.Label>
                  <Form.Control
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={5}>
                <Form.Group controlId="club-campus">
                  <Form.Label>{t('common.campus')}</Form.Label>
                  <Form.Select
                    required
                    value={campusId}
                    onChange={(e) => setCampusId(e.target.value)}
                  >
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
                  <Form.Label>{t('admin.clubs.descriptionLabel')}</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="club-instagram">
                  <Form.Label>{t('admin.clubs.instagramLabel')}</Form.Label>
                  <Form.Control
                    type="url"
                    placeholder="https://instagram.com/..."
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group controlId="club-whatsapp">
                  <Form.Label>{t('admin.clubs.whatsappLabel')}</Form.Label>
                  <Form.Control
                    type="url"
                    placeholder="https://chat.whatsapp.com/..."
                    value={whatsappUrl}
                    onChange={(e) => setWhatsappUrl(e.target.value)}
                  />
                </Form.Group>
              </Col>

              {/* Only existing clubs can be hidden (new clubs start active) */}
              {editingId !== null && (
                <Col xs={12}>
                  <Form.Check
                    type="switch"
                    id="club-active"
                    label={t('admin.clubs.activeCheck')}
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                </Col>
              )}

              <Col xs={12}>
                <Button type="submit" disabled={busy || !campusId}>
                  {editingId !== null
                    ? t('admin.clubs.saveBtn')
                    : t('admin.clubs.addBtn')}
                </Button>
              </Col>
            </Row>
          </Form>

          {/* Reps: only for a club that already exists */}
          {editingClub && (
            <section className="border-top mt-4 pt-3">
              <h3 className="h6">{t('admin.clubs.repsHeading')}</h3>
              <p className="small text-muted">{t('admin.clubs.repAutoPromoteHint')}</p>

              {reps.length === 0 ? (
                <p className="small text-muted">{t('admin.clubs.noReps')}</p>
              ) : (
                <ListGroup className="mb-3">
                  {reps.map((rep) => (
                    <ListGroup.Item
                      key={rep.id}
                      className="d-flex justify-content-between align-items-center"
                    >
                      <span>
                        {rep.name}{' '}
                        <span className="small text-muted">{rep.email}</span>
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-danger"
                        disabled={busy}
                        onClick={() => handleRemoveRep(rep)}
                      >
                        {t('admin.clubs.removeRep')}
                        <span className="visually-hidden"> {rep.name}</span>
                      </Button>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}

              <div className="d-flex gap-2">
                <Form.Select
                  size="sm"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  aria-label={t('admin.clubs.selectUserPlaceholder')}
                >
                  <option value="">{t('admin.clubs.selectUserPlaceholder')}</option>
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </Form.Select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline-primary"
                  className="text-nowrap"
                  disabled={busy || !selectedUserId}
                  onClick={handleAssignRep}
                >
                  {t('admin.clubs.assignRep')}
                </Button>
              </div>
            </section>
          )}
        </Modal.Body>

        {/* Delete sits apart from Save so it is not clicked by mistake */}
        {editingClub && (
          <Modal.Footer className="justify-content-start">
            <Button
              type="button"
              variant="outline-danger"
              size="sm"
              disabled={busy}
              onClick={handleDelete}
            >
              {t('admin.clubs.deleteBtn')}
            </Button>
          </Modal.Footer>
        )}
      </Modal>
    </div>
  );
}
