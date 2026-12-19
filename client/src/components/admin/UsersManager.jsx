import { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';
import { formatDate } from '../../utils/format.js';

// Badge color per role
const ROLE_BADGE_PROPS = {
  student: { bg: 'secondary' },
  club_rep: { bg: 'info', text: 'dark' },
  admin: { bg: 'dark' },
};

// The role filter buttons
const ROLE_FILTERS = ['all', 'student', 'club_rep', 'admin'];

// Admin "Kullanıcılar": search users, change roles, assign clubs
export default function UsersManager({
  users,
  clubs,
  currentUserId,
  onChanged,
}) {
  const { locale, t } = useLanguage();
  // Search box and role filter
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  // The club picked in each user's dropdown: { userId: clubId }
  const [clubSelections, setClubSelections] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Change a user's role (the server blocks unsafe changes)
  async function handleRoleChange(targetUser, nextRole) {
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

  // Make this user a rep of the picked club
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

  // Remove this user from a club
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

  // Filter the list by role and by the search text (name or email)
  const normalizedQuery = userQuery.trim().toLocaleLowerCase('tr-TR');
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = `${u.name || ''} ${u.email || ''}`.toLocaleLowerCase('tr-TR');
    return haystack.includes(normalizedQuery);
  });

  return (
    <Card className="shadow-sm">
      <Card.Body>
        <h2 className="h5 mb-1">{t('admin.users.heading')}</h2>
        <p className="text-muted small mb-3">{t('admin.users.subtitle')}</p>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <Form.Control
            type="search"
            size="sm"
            style={{ maxWidth: '280px' }}
            placeholder={t('admin.users.searchPlaceholder')}
            aria-label={t('admin.users.searchPlaceholder')}
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
          />

          <div className="d-flex flex-wrap gap-1" role="group">
            {ROLE_FILTERS.map((rf) => {
              const selected = roleFilter === rf;
              const label =
                rf === 'all' ? t('admin.users.filterAll') : t(`roles.${rf}`);
              return (
                <Button
                  key={rf}
                  type="button"
                  size="sm"
                  variant={selected ? 'dark' : 'outline-secondary'}
                  aria-pressed={selected}
                  onClick={() => setRoleFilter(rf)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>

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

        {users.length === 0 ? (
          <Alert variant="light" className="border mb-0" role="status">
            {t('admin.users.empty')}
          </Alert>
        ) : filteredUsers.length === 0 ? (
          <Alert variant="light" className="border mb-0" role="status">
            {t('admin.users.noMatches')}
          </Alert>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="users-table-caption"
            className="table-responsive"
          >
            {/* The list of users */}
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
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const roleBusy = busyKey === `role-${u.id}`;
                  const badgeProps = ROLE_BADGE_PROPS[u.role] || {
                    bg: 'secondary',
                  };
                  const assignedIds = new Set((u.clubs || []).map((c) => c.id));
                  const availableClubs = clubs.filter(
                    (club) => !assignedIds.has(club.id)
                  );
                  const selectedClubId = clubSelections[u.id] || '';
                  const joinedLabel = formatDate(u.created_at, locale);

                  return (
                    <tr key={u.id}>
                      <th scope="row" className="fw-normal">
                        <div className="d-flex align-items-center flex-wrap gap-2">
                          <strong>{u.name}</strong>
                          {isSelf && (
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
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <Badge bg={badgeProps.bg} text={badgeProps.text}>
                            {t(`roles.${u.role}`)}
                          </Badge>

                          {u.role !== 'admin' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-dark"
                              disabled={roleBusy}
                              onClick={() => handleRoleChange(u, 'admin')}
                            >
                              {t('admin.users.makeAdmin')}
                            </Button>
                          )}

                          {(u.role === 'club_rep' ||
                            (u.role === 'admin' && !isSelf)) && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-secondary"
                              disabled={roleBusy}
                              onClick={() => handleRoleChange(u, 'student')}
                            >
                              {t('admin.users.makeStudent')}
                            </Button>
                          )}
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
                          <div className="d-flex align-items-start gap-2 mt-2">
                            <div style={{ minWidth: '14rem', maxWidth: '20rem', flex: 1 }}>
                              <Form.Select
                                size="sm"
                                value={selectedClubId}
                                onChange={(e) =>
                                  setClubSelections((prev) => ({
                                    ...prev,
                                    [u.id]: e.target.value,
                                  }))
                                }
                                aria-label={`${t('admin.users.colClubs')} — ${u.name}`}
                              >
                                <option value="">
                                  {t('admin.users.assignPlaceholder')}
                                </option>
                                {availableClubs.map((club) => (
                                  <option key={club.id} value={club.id}>
                                    {club.name}
                                    {club.campus_name ? ` (${club.campus_name})` : ''}
                                  </option>
                                ))}
                              </Form.Select>
                            </div>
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
