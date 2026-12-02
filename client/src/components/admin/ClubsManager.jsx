import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';
import SearchableSelect from './SearchableSelect.jsx';

export default function ClubsManager({ clubs, campuses, users, onChanged }) {
  const { t } = useLanguage();
  const nameInputRef = useRef(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [campusId, setCampusId] = useState('');
  const [description, setDescription] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [clubQuery, setClubQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('all');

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
    setCampusId(campuses[0] ? String(campuses[0].id) : '');
    setDescription('');
    setInstagramUrl('');
    setWhatsappUrl('');
    setIsActive(true);
    setShowForm(false);
  }

  function startEdit(club) {
    setError('');
    setSuccess('');
    setEditingId(club.id);
    setName(club.name);
    setCampusId(String(club.campus_id));
    setDescription(club.description || '');
    setInstagramUrl(club.instagram_url || '');
    setWhatsappUrl(club.whatsapp_url || '');
    setIsActive(Boolean(club.is_active));
    setShowForm(true);
    setTimeout(() => nameInputRef.current?.focus(), 0);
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
        setError(data.error || t('app.serverError'));
        return;
      }

      const savedName = data.club?.name || name;
      resetForm();
      setSuccess(
        t(isEditing ? 'admin.clubs.updatedMsg' : 'admin.clubs.createdMsg', {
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
        setError(data.error || t('app.serverError'));
        return;
      }

      setSuccess(
        t('admin.clubs.statusMsg', {
          name: club.name,
          status: nextActive ? t('status.active') : t('status.inactive'),
        })
      );
      await onChanged();
    } catch {
      setError(t('app.serverError'));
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
        setError(data.error || t('app.serverError'));
        return;
      }

      if (editingId === club.id) {
        resetForm();
      }
      setSuccess(t('admin.clubs.deletedMsg', { name: club.name }));
      await onChanged();
    } catch {
      setError(t('app.serverError'));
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
        setError(data.error || t('app.serverError'));
        return;
      }

      setSelectedRepByClub((prev) => ({ ...prev, [club.id]: '' }));
      setSuccess(
        t('admin.clubs.repAssignedMsg', {
          rep: data.rep?.name || '',
          club: club.name,
        })
      );
      await onChanged();
    } catch {
      setError(t('app.serverError'));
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
        setError(data.error || t('app.serverError'));
        return;
      }

      setSuccess(
        t('admin.clubs.repRemovedMsg', { rep: rep.name, club: club.name })
      );
      await onChanged();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyRepKey('');
    }
  }

  const normalizedClubQuery = clubQuery.trim().toLocaleLowerCase('tr-TR');
  const filteredClubs = clubs.filter((club) => {
    if (
      campusFilter !== 'all' &&
      String(club.campus_id) !== String(campusFilter)
    ) {
      return false;
    }
    if (!normalizedClubQuery) return true;
    const haystack = `${club.name || ''} ${club.campus_name || ''} ${club.description || ''}`.toLocaleLowerCase('tr-TR');
    return haystack.includes(normalizedClubQuery);
  });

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

      <Card className="mb-3 shadow-sm">
        <Card.Body className="py-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
              <Form.Control
                type="search"
                size="sm"
                style={{ maxWidth: '280px' }}
                placeholder={t('admin.clubs.searchPlaceholder')}
                aria-label={t('admin.clubs.searchPlaceholder')}
                value={clubQuery}
                onChange={(e) => setClubQuery(e.target.value)}
              />

              <div
                className="d-flex flex-wrap gap-1"
                role="group"
                aria-label={t('home.campusAria')}
              >
                <Button
                  type="button"
                  size="sm"
                  variant={campusFilter === 'all' ? 'dark' : 'outline-secondary'}
                  aria-pressed={campusFilter === 'all'}
                  onClick={() => setCampusFilter('all')}
                >
                  {t('common.allCampuses')}
                </Button>
                {campuses.map((campus) => {
                  const selected = campusFilter === String(campus.id);
                  return (
                    <Button
                      key={campus.id}
                      type="button"
                      size="sm"
                      variant={selected ? 'dark' : 'outline-secondary'}
                      aria-pressed={selected}
                      onClick={() => setCampusFilter(String(campus.id))}
                    >
                      {campus.name}
                    </Button>
                  );
                })}
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant={showForm ? 'outline-secondary' : 'primary'}
              onClick={() => {
                if (showForm) {
                  resetForm();
                } else {
                  setShowForm(true);
                  setTimeout(() => nameInputRef.current?.focus(), 0);
                }
              }}
            >
              {showForm ? t('admin.clubs.hideForm') : t('admin.clubs.toggleAdd')}
            </Button>
          </div>
        </Card.Body>
      </Card>

      {showForm && (
        <Card className="mb-4 shadow-sm border-primary-subtle">
          <Card.Body>
            <h2 id="club-form-heading" className="h5 mb-3">
              {editingId !== null ? t('admin.clubs.edit') : t('admin.clubs.add')}
            </h2>

            <Form
              method="post"
              aria-labelledby="club-form-heading"
              onSubmit={handleSubmit}
            >
              <Row className="g-3">
                <Col md={7}>
                  <Form.Group controlId="club-name">
                    <Form.Label>{t('admin.clubs.nameLabel')}</Form.Label>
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

                <Col md={5}>
                  <fieldset>
                    <legend className="form-label mb-2 fs-6">
                      {t('common.campus')}
                    </legend>
                    {campuses.length === 0 ? (
                      <span className="text-muted small">
                        {t('admin.clubs.noCampusesOption')}
                      </span>
                    ) : (
                      <div className="d-flex flex-wrap gap-2">
                        {campuses.map((campus) => {
                          const selected = String(campusId) === String(campus.id);
                          return (
                            <Button
                              key={campus.id}
                              type="button"
                              size="sm"
                              variant={selected ? 'primary' : 'outline-secondary'}
                              aria-pressed={selected}
                              onClick={() => setCampusId(String(campus.id))}
                            >
                              {campus.name}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </fieldset>
                </Col>

                <Col xs={12}>
                  <Form.Group controlId="club-description">
                    <Form.Label>{t('admin.clubs.descriptionLabel')}</Form.Label>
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
                    <Form.Label>{t('admin.clubs.instagramLabel')}</Form.Label>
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
                    <Form.Label>{t('admin.clubs.whatsappLabel')}</Form.Label>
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
                      label={t('admin.clubs.activeCheck')}
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                    />
                  </Col>
                )}

                <Col xs={12} className="d-flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting || campuses.length === 0 || !campusId}
                  >
                    {submitting
                      ? t('common.saving')
                      : editingId !== null
                        ? t('admin.clubs.saveBtn')
                        : t('admin.clubs.addBtn')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline-secondary"
                    onClick={resetForm}
                    disabled={submitting}
                  >
                    {t('common.cancel')}
                  </Button>
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>
      )}

      <div className="d-flex flex-column gap-3">
        {clubs.length === 0 && (
          <Alert variant="info">{t('admin.clubs.empty')}</Alert>
        )}

        {clubs.length > 0 && filteredClubs.length === 0 && (
          <Alert variant="light" className="border">
            {t('admin.clubs.noMatches')}
          </Alert>
        )}

        {filteredClubs.map((club) => {
          const reps = club.reps || [];
          const assignedIds = new Set(reps.map((r) => r.id));
          const availableUsers = users.filter((u) => !assignedIds.has(u.id));
          const userOptions = availableUsers.map((u) => ({
            value: String(u.id),
            label: u.name,
            sublabel: `${u.email} · ${t(`roles.${u.role}`)}`,
          }));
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
                        {club.is_active
                          ? t('status.active')
                          : t('status.inactive')}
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
                      {t('common.edit')}
                      <span className="visually-hidden"> {club.name}</span>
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
                      {club.is_active
                        ? t('admin.clubs.deactivate')
                        : t('admin.clubs.activate')}
                      <span className="visually-hidden"> {club.name}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-danger"
                      onClick={() => handleDeleteClub(club)}
                      disabled={clubBusy}
                    >
                      {t('common.delete')}
                      <span className="visually-hidden"> {club.name}</span>
                    </Button>
                  </div>
                </div>

                {club.description && (
                  <p className="text-muted small mb-3">{club.description}</p>
                )}

                <div className="border-top pt-3">
                  <div className="small fw-semibold mb-2">
                    {t('admin.clubs.repsHeading')}
                  </div>

                  {reps.length === 0 ? (
                    <p className="text-muted small mb-2">
                      {t('admin.clubs.noReps')}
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
                              <span className="text-muted">
                                ({t(`roles.${rep.role}`)})
                              </span>
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-danger"
                              className="py-0 px-1"
                              onClick={() => handleRemoveRep(club, rep)}
                              disabled={busyRepKey === repKey}
                            >
                              {t('admin.clubs.removeRep')}
                              <span className="visually-hidden">
                                {' '}
                                {rep.name} — {club.name}
                              </span>
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="d-flex flex-wrap gap-2 align-items-start">
                    <div style={{ flex: '1 1 280px', maxWidth: '380px' }}>
                      <SearchableSelect
                        id={`club-rep-search-${club.id}`}
                        options={userOptions}
                        value={selectedUserId}
                        onChange={(val) =>
                          setSelectedRepByClub((prev) => ({
                            ...prev,
                            [club.id]: val,
                          }))
                        }
                        placeholder={t('admin.clubs.selectUserPlaceholder')}
                        ariaLabel={`${t('admin.clubs.selectUserPlaceholder')} — ${club.name}`}
                        noResultsText={t('common.noSearchResults')}
                      />
                    </div>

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
                        ? t('admin.clubs.assigning')
                        : t('admin.clubs.assignRep')}
                      <span className="visually-hidden"> — {club.name}</span>
                    </Button>
                  </div>
                  <div className="form-text mt-1">
                    {t('admin.clubs.repAutoPromoteHint')}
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
