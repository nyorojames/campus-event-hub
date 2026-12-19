import { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Badge color per role
const ROLE_BADGE_PROPS = {
  student: { bg: 'secondary' },
  club_rep: { bg: 'info', text: 'dark' },
  admin: { bg: 'dark' },
};

// The role filter buttons
const ROLE_FILTERS = ['all', 'student', 'club_rep', 'admin'];

// "Kullanıcılar": search users and change their role.
// (Reps are assigned to clubs on the "Kulüpler & Temsilciler" page.)
export default function UsersManager({ users, currentUserId, onChanged }) {
  const { t } = useLanguage();
  // Search box and role filter
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  // The user whose role button was just clicked
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Change a user's role (the server blocks unsafe changes)
  async function handleRoleChange(targetUser, nextRole) {
    setError('');
    setSuccess('');
    setBusyUserId(targetUser.id);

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
      setBusyUserId(null);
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
        {/* Search box and role filter */}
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

        {filteredUsers.length === 0 ? (
          <Alert variant="light" className="border mb-0" role="status">
            {t('admin.users.noMatches')}
          </Alert>
        ) : (
          <div className="table-responsive">
            {/* The list of users */}
            <Table hover className="align-middle mb-0">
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
                  const isBusy = busyUserId === u.id;
                  const badgeProps = ROLE_BADGE_PROPS[u.role] || { bg: 'secondary' };
                  const clubNames = (u.clubs || []).map((c) => c.name).join(', ');

                  return (
                    <tr key={u.id}>
                      <th scope="row" className="fw-normal">
                        <strong>{u.name}</strong>
                        {isSelf && (
                          <Badge bg="dark" className="ms-2">
                            {t('admin.users.you')}
                          </Badge>
                        )}
                        <div className="small text-muted">{u.email}</div>
                      </th>

                      {/* Role, and the buttons to change it */}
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
                              disabled={isBusy}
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
                              disabled={isBusy}
                              onClick={() => handleRoleChange(u, 'student')}
                            >
                              {t('admin.users.makeStudent')}
                            </Button>
                          )}
                        </div>
                      </td>

                      {/* Clubs this user is a rep of (read only) */}
                      <td className="small">
                        {clubNames || <span className="text-muted">—</span>}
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
