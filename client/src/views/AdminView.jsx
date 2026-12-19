import { useCallback, useEffect, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import ApprovalQueue from '../components/admin/ApprovalQueue.jsx';
import ClubsManager from '../components/admin/ClubsManager.jsx';
import UsersManager from '../components/admin/UsersManager.jsx';
import CategoryManager from '../components/admin/CategoryManager.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// Where each list comes from (the JSON answer uses the same name: { clubs: [...] })
const LIST_URLS = {
  campuses: '/api/campuses',
  categories: '/api/categories',
  clubs: '/api/admin/clubs',
  users: '/api/admin/users',
};

// The lists each page needs. The approval queue loads its own posts.
const LISTS_BY_SECTION = {
  approval: [],
  clubs: ['campuses', 'clubs', 'users'],
  users: ['users'],
  categories: ['categories'],
};

// The admin pages: /admin/approval, /admin/clubs, /admin/users, /admin/categories.
// They use the normal site layout; the admin bar under the navbar links to them.
// section = which page to show. onPendingChange = refresh the number on the admin bar.
// App gives each page its own AdminView (key={section}), so it loads once per page.
export default function AdminView({ section, user, onPendingChange }) {
  const { t } = useLanguage();
  // { campuses: [], categories: [], clubs: [], users: [] }; only this page's lists get filled
  const [lists, setLists] = useState({ campuses: [], categories: [], clubs: [], users: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load this page's lists at the same time.
  // Called when the page opens and again after every change.
  const loadAdminData = useCallback(async () => {
    const names = LISTS_BY_SECTION[section];
    const responses = await Promise.all(names.map((name) => apiFetch(LIST_URLS[name])));
    const bodies = await Promise.all(responses.map((res) => res.json()));

    // Stop at the first request that failed
    const failed = responses.find((res) => !res.ok);
    if (failed) {
      throw new Error(`HTTP ${failed.status}`);
    }

    setLists((prev) => {
      const next = { ...prev };
      names.forEach((name, i) => {
        next[name] = bodies[i][name] || [];
      });
      return next;
    });
  }, [section]);

  // Load the data once, when the admin opens one of these pages
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadAdminData();
      } catch {
        if (!cancelled) setError(t('app.serverError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadAdminData, t]);

  return (
    <div>
      <header className="mb-4">
        <h1 className="h3 mb-1">{t(`admin.nav.${section}`)}</h1>
        <p className="text-muted mb-0">{t(`admin.sub.${section}`)}</p>
      </header>

      {/* The approval queue loads its own posts */}
      {section === 'approval' && <ApprovalQueue onChanged={onPendingChange} />}

      {/* The other pages: loading → error → the page */}
      {section !== 'approval' && loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t('admin.loading')}</span>
        </div>
      )}

      {section !== 'approval' && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && (
        <>
          {section === 'clubs' && (
            <ClubsManager
              clubs={lists.clubs}
              campuses={lists.campuses}
              users={lists.users}
              onChanged={loadAdminData}
            />
          )}

          {section === 'users' && (
            <UsersManager
              users={lists.users}
              currentUserId={user?.id}
              onChanged={loadAdminData}
            />
          )}

          {section === 'categories' && (
            <CategoryManager items={lists.categories} onChanged={loadAdminData} />
          )}
        </>
      )}
    </div>
  );
}
