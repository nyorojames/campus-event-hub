import { useCallback, useEffect, useState } from 'react';
import { Alert, Container } from 'react-bootstrap';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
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
import RepPanelView from './views/RepPanelView.jsx';
import AdminView from './views/AdminView.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { apiFetch, clearCsrfToken } from './utils/api.js';
import { useLanguage } from './i18n/LanguageContext.jsx';
import { useSiteStats } from './utils/useSiteStats.js';

export default function App() {
  const { t } = useLanguage();
  // The logged-in user (null = not logged in)
  const [user, setUser] = useState(null);
  // true until we know whether someone is logged in
  const [authLoading, setAuthLoading] = useState(true);
  // IDs of the events this user saved (a Set, so .has(id) is quick)
  const [savedEventIds, setSavedEventIds] = useState(() => new Set());
  // Visitor numbers for the footer (pings every 30 seconds)
  const siteStats = useSiteStats();

  useEffect(() => {
    // If the component closes before the answer arrives, ignore the answer
    let cancelled = false;

    // Ask the server who is logged in (on page load or refresh)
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
        // Server down: stay logged out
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
    // Load the saved event IDs whenever the user logs in or out (students only)
    if (user?.role !== 'student') {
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
        // Failed: leave the list empty
      }
    }

    loadSavedIds();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Save or unsave an event. Returns the new state (true = saved).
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

  // Log out on the server, then clear everything here
  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearCsrfToken();
      setSavedEventIds(new Set());
      setUser(null);
    }
  }

  // Number of posts waiting for approval, shown on the admin bar (admins only)
  const [pendingCount, setPendingCount] = useState(0);
  const location = useLocation();

  const loadPendingCount = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const res = await apiFetch('/api/admin/pending-count');
      if (res.ok) {
        const data = await res.json();
        setPendingCount(data.count);
      }
    } catch {
      // Failed: keep the old number
    }
  }, [user]);

  // Refresh the number whenever the admin opens another page
  useEffect(() => {
    loadPendingCount();
  }, [loadPendingCount, location.pathname]);

  // The 4 admin pages share the same guard (admins only)
  function adminPage(section) {
    return (
      <ProtectedRoute user={user} authLoading={authLoading} allowedRoles={["admin"]}>
        {/* key: a new AdminView per page, so each page loads its own data */}
        <AdminView key={section} section={section} user={user} onPendingChange={loadPendingCount} />
      </ProtectedRoute>
    );
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar
        user={user} // null = visitor, or { name, role, ... }
        authLoading={authLoading} // true while App asks /api/me "who am I?"
        savedCount={savedEventIds.size} // the Set's .size = number saved
        pendingCount={pendingCount} // posts waiting for approval (admin bar)
        onLogout={handleLogout}
      />

      <Container as="main" id="main-content" className="flex-grow-1 pb-4">
        {/* Which page to show for each URL */}
        <Routes>
          <Route
            path="/"
            element={
              // Admins start on their approval queue and reps on their club panel
              // (also right after login)
              user?.role === "admin" ? (
                <Navigate to="/admin/approval" replace />
              ) : user?.role === "club_rep" ? (
                <Navigate to="/rep" replace />
              ) : (
                <HomeView
                  user={user}
                  savedEventIds={savedEventIds}
                  onToggleSave={handleToggleSaveEvent}
                />
              )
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
          {/* ProtectedRoute: only logged-in users (and only allowedRoles, if given) */}
          <Route
            path="/saved"
            element={
              <ProtectedRoute
                user={user}
                authLoading={authLoading}
                allowedRoles={["student"]}
              >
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
                allowedRoles={["club_rep"]}
              >
                <RepPanelView />
              </ProtectedRoute>
            }
          />
          {/* Admin pages (linked from the admin bar); /admin opens the approval queue */}
          <Route path="/admin" element={<Navigate to="/admin/approval" replace />} />
          <Route path="/admin/approval" element={adminPage("approval")} />
          <Route path="/admin/clubs" element={adminPage("clubs")} />
          <Route path="/admin/users" element={adminPage("users")} />
          <Route path="/admin/categories" element={adminPage("categories")} />
          {/* Any other URL: "page not found" */}
          <Route
            path="*"
            element={
              <Alert variant="warning" role="status" className="my-3">
                <h1 className="h4 mb-2">{t("app.notFoundTitle")}</h1>
                <p className="mb-3">{t("app.notFoundBody")}</p>
                <Link to="/" className="btn btn-primary btn-sm">
                  {t("app.backToEvents")}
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
