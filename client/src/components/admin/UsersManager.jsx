import { useState } from 'react';
import { Alert, Badge, Button, Form, Modal, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Badge color per role
const ROLE_BADGE_PROPS = {
  student: { bg: 'secondary' },
  club_rep: { bg: 'info', text: 'dark' },
  admin: { bg: 'dark' },
};

// "Kullanıcılar": a short list (name + role). "Yönet" opens a window with the
// user's details and the one role change that makes sense for them.
// (Reps are assigned on the clubs page.)
export default function UsersManager({ users, currentUserId, onChanged }) {
  const { t } = useLanguage();
  // Search box and role filter
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  // The user open in the window (null = closed)
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedUser = users.find((u) => u.id === selectedId) || null;

  function openUser(user) {
    setError('');
    setSuccess('');
    setSelectedId(user.id);
  }

  // Change the role (the server blocks unsafe changes), then close the window.
  // Asks "are you sure?" first; Cancel stops here and nothing is sent.
  async function handleRoleChange(nextRole) {
    const question = t(
      nextRole === 'admin' ? 'admin.users.confirmMakeAdmin' : 'admin.users.confirmMakeStudent',
      { name: selectedUser.name }
    );
    if (!window.confirm(question)) return;

    setError('');
    setBusy(true);

    try {
      const res = await apiFetch(`/api/admin/users/${selectedUser.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return;
      }

      setSelectedId(null);
      setSuccess(
        t('admin.users.roleUpdated', {
          name: data.user.name,
          role: t(`roles.${data.user.role}`),
        })
      );
      await onChanged();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusy(false);
    }
  }

  function roleBadge(role) {
    const props = ROLE_BADGE_PROPS[role];
    return (
      <Badge bg={props.bg} text={props.text}>
        {t(`roles.${role}`)}
      </Badge>
    );
  }

  // Filter the list by role and by the search text (the name only).
  // Turkish lower-casing, so "İrem" is found by typing "irem".
  const normalizedQuery = userQuery.trim().toLocaleLowerCase('tr-TR');
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) {
      return false;
    }
    return u.name.toLocaleLowerCase('tr-TR').includes(normalizedQuery);
  });

  return (
    <div>
      {/* Search box and role filter */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <Form.Control
          type="search"
          style={{ maxWidth: '300px' }}
          placeholder={t('admin.users.searchPlaceholder')}
          aria-label={t('admin.users.searchPlaceholder')}
          value={userQuery}
          onChange={(e) => setUserQuery(e.target.value)}
        />
        <Form.Select
          style={{ maxWidth: '220px' }}
          aria-label={t('admin.users.colRole')}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">{t('admin.users.filterAll')}</option>
          <option value="student">{t('roles.student')}</option>
          <option value="club_rep">{t('roles.club_rep')}</option>
          <option value="admin">{t('roles.admin')}</option>
        </Form.Select>
      </div>

      {success && (
        <Alert variant="success" role="status">
          {success}
        </Alert>
      )}

      {filteredUsers.length === 0 ? (
        <Alert variant="light" className="border" role="status">
          {t('admin.users.noMatches')}
        </Alert>
      ) : (
        <Table hover className="align-middle bg-white border">
          <thead>
            <tr>
              <th scope="col">{t('admin.users.colUser')}</th>
              <th scope="col">{t('admin.users.colRole')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id}>
                <th scope="row" className="fw-semibold">
                  {u.name}
                </th>
                <td>{roleBadge(u.role)}</td>
                <td className="text-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-primary"
                    onClick={() => openUser(u)}
                  >
                    {t('admin.users.manage')}
                    <span className="visually-hidden"> {u.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {/* The "Yönet" window: details + one role change */}
      <Modal show={selectedUser !== null} onHide={() => setSelectedId(null)}>
        {selectedUser && (
          <>
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5">
                {selectedUser.name}
              </Modal.Title>
            </Modal.Header>

            <Modal.Body>
              {error && (
                <Alert variant="danger" role="alert">
                  {error}
                </Alert>
              )}

              <dl className="mb-0">
                <dt>{t('admin.users.email')}</dt>
                <dd>{selectedUser.email}</dd>
                <dt>{t('admin.users.colRole')}</dt>
                <dd>{roleBadge(selectedUser.role)}</dd>
                {/* Only reps manage clubs */}
                {selectedUser.role === 'club_rep' && (
                  <>
                    <dt>{t('admin.users.clubs')}</dt>
                    <dd>{selectedUser.clubs.map((c) => c.name).join(', ')}</dd>
                  </>
                )}
              </dl>
            </Modal.Body>

            {/* The one role change that fits this user */}
            <Modal.Footer className="d-block">
              {selectedUser.id === currentUserId ? (
                <p className="small text-muted mb-0">{t('admin.users.selfNote')}</p>
              ) : selectedUser.role === 'student' ? (
                <>
                  <Button
                    type="button"
                    variant="dark"
                    disabled={busy}
                    onClick={() => handleRoleChange('admin')}
                  >
                    {t('admin.users.makeAdmin')}
                  </Button>
                  <p className="small text-muted mt-2 mb-0">
                    {t('admin.users.makeAdminHint')}
                  </p>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline-secondary"
                    disabled={busy}
                    onClick={() => handleRoleChange('student')}
                  >
                    {t('admin.users.makeStudent')}
                  </Button>
                  <p className="small text-muted mt-2 mb-0">
                    {t('admin.users.makeStudentHint')}
                  </p>
                </>
              )}
            </Modal.Footer>
          </>
        )}
      </Modal>
    </div>
  );
}
