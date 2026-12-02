import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

function formatJoinedDate(value, locale) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, { dateStyle: 'medium' });
}

export default function UsersManager({
  users,
  clubs,
  currentUserId,
  onChanged,
}) {
  const { locale, t } = useLanguage();
  const [roleDrafts, setRoleDrafts] = useState({});
  const [clubSelections, setClubSelections] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const nextDrafts = {};
    for (const u of users) {
      nextDrafts[u.id] = u.role;
    }
    setRoleDrafts(nextDrafts);
  }, [users]);

  async function handleSaveRole(targetUser) {
    const nextRole = roleDrafts[targetUser.id] || targetUser.role;
    setError('');
    setSuccess('');
    setBusyKey(`role-${targetUser.id}`);

    try {
      const res = await apiFetch(`/api/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRoleDrafts((prev) => ({
          ...prev,
          [targetUser.id]: targetUser.role,
        }));
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setSuccess(
        t('admin.users.roleUpdated', {
          name: data.user.name,
          role: t(`roles.${data.user.role}`),
        })
      );
      await onChanged();
    } catch (err) {
      setError(err.message || t('app.serverError'));
    } finally {
      setBusyKey('');
    }
  }

  async function handleAssignClub(targetUser) {
    const selectedClubId = clubSelections[targetUser.id];
    if (!selectedClubId) return;

    setError('');
    setSuccess('');
    setBusyKey(`assign-${targetUser.id}`);

    try {
      const res = await apiFetch(`/api/admin/clubs/${selectedClubId}/reps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: targetUser.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setClubSelections((prev) => ({ ...prev, [targetUser.id]: '' }));
      setSuccess(t('admin.users.assigned', { name: targetUser.name }));
      await onChanged();
    } catch (err) {
      setError(err.message || t('app.serverError'));
    } finally {
      setBusyKey('');
    }
  }

  async function handleRemoveClub(targetUser, club) {
    setError('');
    setSuccess('');
    setBusyKey(`remove-${targetUser.id}-${club.id}`);

    try {
      const res = await apiFetch(
        `/api/admin/clubs/${club.id}/reps/${targetUser.id}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setSuccess(
        t('admin.users.removed', { name: targetUser.name, club: club.name })
      );
      await onChanged();
    } catch (err) {
      setError(err.message || t('app.serverError'));
    } finally {
      setBusyKey('');
    }
  }

  return (
    <Card className="shadow-sm">
      <Card.Body>
        <h2 className="h5 mb-1">{t('admin.users.heading')}</h2>
        <p className="text-muted small mb-3">{t('admin.users.subtitle')}</p>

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

        {users.length === 0 ? (
          <Alert variant="light" className="border mb-0" role="status">
            {t('admin.users.empty')}
          </Alert>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="users-table-caption"
            className="table-responsive"
          >
            <Table hover align="middle" className="mb-0">
              <caption id="users-table-caption" className="visually-hidden">
                {t('admin.users.caption')}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t('admin.users.colUser')}</th>
                  <th scope="col">{t('admin.users.colRole')}</th>
                  <th scope="col">{t('admin.users.colClubs')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const draftRole = roleDrafts[u.id] || u.role;
                  const assignedIds = new Set((u.clubs || []).map((c) => c.id));
                  const availableClubs = clubs.filter(
                    (club) => !assignedIds.has(club.id)
                  );
                  const selectedClubId = clubSelections[u.id] || '';
                  const joinedLabel = formatJoinedDate(u.created_at, locale);

                  return (
                    <tr key={u.id}>
                      <th scope="row" className="fw-normal">
                        <div className="d-flex align-items-center flex-wrap gap-2">
                          <strong>{u.name}</strong>
                          {u.id === currentUserId && (
                            <Badge bg="dark">{t('admin.users.you')}</Badge>
                          )}
                        </div>
                        <div className="small text-muted">{u.email}</div>
                        {joinedLabel && (
                          <div className="small text-muted">
                            {t('admin.users.joined')} {joinedLabel}
                          </div>
                        )}
                      </th>

                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <Form.Select
                            size="sm"
                            aria-label={`${t('admin.users.colRole')} — ${u.name}`}
                            style={{ minWidth: '8.5rem' }}
                            value={draftRole}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="student">
                              {t('roles.student')}
                            </option>
                            <option value="club_rep">
                              {t('roles.club_rep')}
                            </option>
                            <option value="admin">{t('roles.admin')}</option>
                          </Form.Select>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-primary"
                            disabled={
                              draftRole === u.role ||
                              busyKey === `role-${u.id}`
                            }
                            onClick={() => handleSaveRole(u)}
                          >
                            {t('common.save')}
                          </Button>
                        </div>
                      </td>

                      <td>
                        {(u.clubs || []).length > 0 ? (
                          <div className="d-flex flex-wrap gap-2">
                            {u.clubs.map((club) => (
                              <Badge
                                key={club.id}
                                bg="light"
                                text="dark"
                                className="border d-inline-flex align-items-center gap-1 py-1 px-2"
                              >
                                <span>{club.name}</span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="link"
                                  className="p-0 text-danger text-decoration-none lh-1"
                                  disabled={
                                    busyKey === `remove-${u.id}-${club.id}`
                                  }
                                  onClick={() => handleRemoveClub(u, club)}
                                >
                                  <span aria-hidden="true">&times;</span>
                                  <span className="visually-hidden">
                                    {u.name} — {club.name}
                                  </span>
                                </Button>
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="small text-muted">
                            {t('admin.users.noClubs')}
                          </span>
                        )}

                        {availableClubs.length > 0 && (
                          <div className="d-flex align-items-center gap-2 mt-2">
                            <Form.Select
                              size="sm"
                              aria-label={`${t('admin.users.colClubs')} — ${u.name}`}
                              style={{ minWidth: '10rem' }}
                              value={selectedClubId}
                              onChange={(e) =>
                                setClubSelections((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                            >
                              <option value="">
                                {t('admin.users.assignPlaceholder')}
                              </option>
                              {availableClubs.map((club) => (
                                <option key={club.id} value={club.id}>
                                  {club.name}
                                </option>
                              ))}
                            </Form.Select>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-secondary"
                              disabled={
                                !selectedClubId ||
                                busyKey === `assign-${u.id}`
                              }
                              onClick={() => handleAssignClub(u)}
                            >
                              {t('admin.users.assignBtn')}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </Card.Body>
    </Card>
  );
}
