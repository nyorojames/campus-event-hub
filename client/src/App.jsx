import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { Route, Routes } from 'react-router-dom';
import Navbar from './partials/Navbar.jsx';
import Footer from './partials/Footer.jsx';
import HomeView from './views/HomeView.jsx';
import AnnouncementsView from './views/AnnouncementsView.jsx';
import AnnouncementDetailView from './views/AnnouncementDetailView.jsx';
import LoginView from './views/LoginView.jsx';
import RegisterView from './views/RegisterView.jsx';
import RepPanelView from './views/RepPanelView.jsx';
import AdminView from './views/AdminView.jsx';
import ClubsView from './views/ClubsView.jsx';
import ClubDetailView from './views/ClubDetailView.jsx';
import AlbumDetailView from './views/AlbumDetailView.jsx';
import EventDetailView from './views/EventDetailView.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { apiFetch, clearCsrfToken } from './utils/api.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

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

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearCsrfToken();
      setUser(null);
    }
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar
        user={user}
        authLoading={authLoading}
        onLogout={handleLogout}
      />

      <Container as="main" className="flex-grow-1">
        <Routes>
          <Route path="/" element={<HomeView />} />
          <Route path="/events/:slug" element={<EventDetailView />} />
          <Route path="/announcements" element={<AnnouncementsView />} />
          <Route
            path="/announcements/:slug"
            element={<AnnouncementDetailView />}
          />
          <Route path="/clubs" element={<ClubsView />} />
          <Route path="/clubs/:slug" element={<ClubDetailView />} />
          <Route path="/albums/:slug" element={<AlbumDetailView />} />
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
                <RepPanelView />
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
                <AdminView />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Container>

      <Footer />
    </div>
  );
}
