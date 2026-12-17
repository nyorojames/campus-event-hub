import { Suspense, lazy, useEffect, useState } from 'react';
import { Alert, Container, Spinner } from 'react-bootstrap';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './partials/Navbar.jsx';
import Footer from './partials/Footer.jsx';
import HomeView from './views/HomeView.jsx';
import AnnouncementsView from './views/AnnouncementsView.jsx';
import AnnouncementDetailView from './views/AnnouncementDetailView.jsx';
import LoginView from './views/LoginView.jsx';
import RegisterView from './views/RegisterView.jsx';
import ClubsView from './views/ClubsView.jsx';
import ClubDetailView from './views/ClubDetailView.jsx';
import AlbumDetailView from './views/AlbumDetailView.jsx';
import EventDetailView from './views/EventDetailView.jsx';
import SavedEventsView from './views/SavedEventsView.jsx';
import SitemapView from './views/SitemapView.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { apiFetch, clearCsrfToken } from './utils/api.js';
import { useLanguage } from './i18n/LanguageContext.jsx';
import { useSiteStats } from './utils/useSiteStats.js';

const RepPanelView = lazy(() => import('./views/RepPanelView.jsx'));
const AdminView = lazy(() => import('./views/AdminView.jsx'));

export default function App() {
  const { t } = useLanguage();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedEventIds, setSavedEventIds] = useState(() => new Set());
  // Pings the server on every page, the Admin Console included, so everyone counts as online
  const siteStats = useSiteStats();

  const panelFallback = (
    <div className="d-flex align-items-center justify-content-center gap-2 text-muted my-5">
      <Spinner animation="border" size="sm" aria-hidden="true" />
      <span>{t('app.loadingPanel')}</span>
    </div>
  );

  useEffect(() => {
    let cancelled = false;

    // Ask Express who is logged in on initial page load / refresh
    async function loadCurrentUser() {
      try {
        const res = await apiFetch('/api/me');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setUser(data.user || null);
          }
        }
      } catch {
        // Leave user as null if backend is unreachable
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    loadCurrentUser();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedEventIds(new Set());
      return undefined;
    }

    let cancelled = false;

    async function loadSavedIds() {
      try {
        const res = await apiFetch('/api/saved-events');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setSavedEventIds(new Set(data.savedIds || []));
          }
        }
      } catch {
        // Leave saved bookmarks empty if lookup fails
      }
    }

    loadSavedIds();
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleToggleSaveEvent(postId) {
    const currentlySaved = savedEventIds.has(postId);
    const res = await apiFetch(`/api/saved-events/${postId}`, {
      method: currentlySaved ? "DELETE" : "POST", // saved → DELETE, not saved → POST
    });
    if (!res.ok) {
      return currentlySaved;
    }

    const nextSaved = !currentlySaved;
    setSavedEventIds((prev) => {
      const next = new Set(prev);
      if (nextSaved) {
        next.add(postId);
      } else {
        next.delete(postId);
      }
      return next;
    });
    return nextSaved;
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearCsrfToken();
      setSavedEventIds(new Set());
      setUser(null);
    }
  }

  const location = useLocation();
  const useAdminLayout =
    location.pathname.startsWith('/admin') && user?.role === 'admin';

  if (useAdminLayout) {
    return (
      <Suspense fallback={panelFallback}>
        <AdminView user={user} onLogout={handleLogout} />
      </Suspense>
    );
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar
        user={user}
        authLoading={authLoading}
        savedCount={savedEventIds.size}
        onLogout={handleLogout}
      />

      <Container as="main" id="main-content" className="flex-grow-1 pb-4">
        <Routes>
          <Route
            path="/"
            element={
              <HomeView
                user={user}
                savedEventIds={savedEventIds}
                onToggleSave={handleToggleSaveEvent}
              />
            }
          />
          <Route
            path="/events/:slug"
            element={
              <EventDetailView
                user={user}
                savedEventIds={savedEventIds}
                onToggleSave={handleToggleSaveEvent}
              />
            }
          />
          <Route path="/announcements" element={<AnnouncementsView />} />
          <Route
            path="/announcements/:slug"
            element={<AnnouncementDetailView />}
          />
          <Route path="/clubs" element={<ClubsView />} />
          <Route
            path="/clubs/:slug"
            element={
              <ClubDetailView
                user={user}
                savedEventIds={savedEventIds}
                onToggleSave={handleToggleSaveEvent}
              />
            }
          />
          <Route path="/albums/:slug" element={<AlbumDetailView />} />
          <Route path="/sitemap" element={<SitemapView />} />
          <Route
            path="/saved"
            element={
              <ProtectedRoute user={user} authLoading={authLoading}>
                <SavedEventsView
                  user={user}
                  savedEventIds={savedEventIds}
                  onToggleSave={handleToggleSaveEvent}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={<LoginView user={user} onAuthSuccess={setUser} />}
          />
          <Route
            path="/register"
            element={<RegisterView user={user} onAuthSuccess={setUser} />}
          />
          <Route
            path="/rep"
            element={
              <ProtectedRoute
                user={user}
                authLoading={authLoading}
                allowedRoles={['club_rep', 'admin']}
              >
                <Suspense fallback={panelFallback}>
                  <RepPanelView />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute
                user={user}
                authLoading={authLoading}
                allowedRoles={['admin']}
              >
                <Suspense fallback={panelFallback}>
                  <AdminView user={user} onLogout={handleLogout} />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={
              <Alert variant="warning" role="status" className="my-3">
                <h1 className="h4 mb-2">{t('app.notFoundTitle')}</h1>
                <p className="mb-3">{t('app.notFoundBody')}</p>
                <Link to="/" className="btn btn-primary btn-sm">
                  {t('app.backToEvents')}
                </Link>
              </Alert>
            }
          />
        </Routes>
      </Container>

      <Footer stats={siteStats} />
    </div>
  );
}
