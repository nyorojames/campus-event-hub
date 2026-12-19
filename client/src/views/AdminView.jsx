import { useCallback, useEffect, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import ApprovalQueue from '../components/admin/ApprovalQueue.jsx';
import ClubsManager from '../components/admin/ClubsManager.jsx';
import UsersManager from '../components/admin/UsersManager.jsx';
import CategoryManager from '../components/admin/CategoryManager.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// The admin pages: /admin/approval, /admin/clubs, /admin/users, /admin/categories.
// They use the normal site layout; the admin bar under the navbar links to them.
// section = which page to show. onPendingChange = refresh the number on the admin bar.
export default function AdminView({ section, user, onPendingChange }) {
  const { t } = useLanguage();
  // The data the clubs, users and categories pages need
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the lists with 4 requests at the same time.
  // Called when the page opens and again after every change.
  const loadAdminData = useCallback(async () => {
    const responses = await Promise.all([
      apiFetch('/api/campuses'),
      apiFetch('/api/categories'),
      apiFetch('/api/admin/clubs'),
      apiFetch('/api/admin/users'),
    ]);
    const [campusesData, categoriesData, clubsData, usersData] =
      await Promise.all(responses.map((res) => res.json()));

    // Stop at the first request that failed
    const failed = responses.find((res) => !res.ok);
    if (failed) {
      throw new Error(`HTTP ${failed.status}`);
    }

    setCampuses(campusesData.campuses || []);
    setCategories(categoriesData.categories || []);
    setClubs(clubsData.clubs || []);
    setUsers(usersData.users || []);
  }, []);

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
              clubs={clubs}
              campuses={campuses}
              users={users}
              onChanged={loadAdminData}
            />
          )}

          {section === 'users' && (
            <UsersManager
              users={users}
              currentUserId={user?.id}
              onChanged={loadAdminData}
            />
          )}

          {section === 'categories' && (
            <CategoryManager items={categories} onChanged={loadAdminData} />
          )}
        </>
      )}
    </div>
  );
}
