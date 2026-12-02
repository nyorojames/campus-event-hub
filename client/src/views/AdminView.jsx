import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import StructureManager from '../components/admin/StructureManager.jsx';
import ClubsManager from '../components/admin/ClubsManager.jsx';
import ApprovalQueue from '../components/admin/ApprovalQueue.jsx';
import UsersManager from '../components/admin/UsersManager.jsx';
import './AdminView.css';

const STAT_LABELS = [
  { key: 'campuses', label: 'Campuses' },
  { key: 'categories', label: 'Categories' },
  { key: 'clubs', label: 'Clubs' },
  { key: 'users', label: 'Users' },
  { key: 'pending_posts', label: 'Pending Posts' },
];

const SECTION_HEADINGS = {
  overview: {
    title: 'Admin Overview',
    subtitle: 'Platform counts, live visitor analytics, and moderation status.',
  },
  approval: {
    title: 'Approval Queue',
    subtitle: 'Review submitted club events and announcements before publication.',
  },
  users: {
    title: 'Users & Roles',
    subtitle: 'Promote or demote accounts and manage club representative assignments.',
  },
  clubs: {
    title: 'Clubs & Reps',
    subtitle: 'Create student clubs, manage active status, and assign club reps.',
  },
  campuses: {
    title: 'Campuses',
    subtitle: 'Add, rename, or remove Samsun University campuses.',
  },
  categories: {
    title: 'Categories',
    subtitle: 'Manage event and announcement categories.',
  },
};

export default function AdminView({ user, onLogout }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [counts, setCounts] = useState(null);
  const [siteStats, setSiteStats] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    const [
      overviewRes,
      statsRes,
      campusesRes,
      categoriesRes,
      clubsRes,
      usersRes,
    ] = await Promise.all([
      apiFetch('/api/admin/overview'),
      apiFetch('/api/admin/stats'),
      apiFetch('/api/campuses'),
      apiFetch('/api/categories'),
      apiFetch('/api/admin/clubs'),
      apiFetch('/api/admin/users'),
    ]);

    const [
      overviewData,
      statsData,
      campusesData,
      categoriesData,
      clubsData,
      usersData,
    ] = await Promise.all([
      overviewRes.json(),
      statsRes.json(),
      campusesRes.json(),
      categoriesRes.json(),
      clubsRes.json(),
      usersRes.json(),
    ]);

    const failed = [
      [overviewRes, overviewData],
      [statsRes, statsData],
      [campusesRes, campusesData],
      [categoriesRes, categoriesData],
      [clubsRes, clubsData],
      [usersRes, usersData],
    ].find(([res]) => !res.ok);

    if (failed) {
      throw new Error(failed[1].error || `HTTP ${failed[0].status}`);
    }

    setCounts(overviewData.counts);
    setSiteStats(statsData);
    setCampuses(campusesData.campuses || []);
    setCategories(categoriesData.categories || []);
    setClubs(clubsData.clubs || []);
    setUsers(usersData.users || []);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadAdminData();
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load admin dashboard');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    init();

    const timer = setInterval(async () => {
      try {
        const res = await apiFetch('/api/admin/stats');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setSiteStats(data);
        }
      } catch {
        // Keep last visible analytics snapshot on transient error
      }
    }, 60_000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [loadAdminData]);

  const navItems = [
    { id: 'overview', label: 'Overview', badge: null },
    {
      id: 'approval',
      label: 'Approval Queue',
      badge: counts?.pending_posts ?? 0,
      highlight: (counts?.pending_posts ?? 0) > 0,
    },
    { id: 'users', label: 'Users & Roles', badge: users.length },
    { id: 'clubs', label: 'Clubs & Reps', badge: clubs.length },
    { id: 'campuses', label: 'Campuses', badge: campuses.length },
    { id: 'categories', label: 'Categories', badge: categories.length },
  ];

  const sectionMeta = SECTION_HEADINGS[activeSection] || SECTION_HEADINGS.overview;

  return (
    <div className="d-flex flex-column min-vh-100">
      <header className="bg-dark text-white border-bottom border-secondary py-2 px-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <Badge bg="warning" text="dark">
              ADMIN
            </Badge>
            <span className="fw-semibold">
              Campus Event Hub — Administration
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            {user && (
              <span className="small text-light me-1">{user.name}</span>
            )}
            <Link to="/" className="btn btn-outline-light btn-sm">
              Public Site
            </Link>
            <Button
              type="button"
              variant="outline-warning"
              size="sm"
              onClick={onLogout}
            >
              Log out
            </Button>
          </div>
        </div>
      </header>

      <div className="d-flex flex-column flex-lg-row flex-grow-1">
        <aside
          aria-label="Admin navigation"
          className="admin-console-sidebar bg-dark text-white p-3 flex-shrink-0 border-end border-secondary"
        >
          <nav
            aria-label="Admin sections"
            className="d-flex flex-row flex-lg-column flex-wrap gap-1"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={isActive ? 'light' : 'outline-light'}
                  aria-current={isActive ? 'page' : undefined}
                  className={`d-flex justify-content-between align-items-center gap-2 text-start ${
                    isActive ? 'fw-semibold' : 'border-0'
                  }`}
                  onClick={() => setActiveSection(item.id)}
                >
                  <span>{item.label}</span>
                  {item.badge !== null && (
                    <Badge
                      bg={
                        item.highlight
                          ? 'warning'
                          : isActive
                            ? 'dark'
                            : 'secondary'
                      }
                      text={item.highlight ? 'dark' : undefined}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </Button>
              );
            })}
          </nav>
        </aside>

        <main
          id="main-content"
          className="admin-console-main flex-grow-1 bg-body-tertiary p-3 p-md-4"
        >
          <div className="mb-4">
            <h1 className="h3 mb-1">{sectionMeta.title}</h1>
            <p className="text-muted mb-0">{sectionMeta.subtitle}</p>
          </div>

          {loading && (
            <div className="d-flex align-items-center gap-2 text-muted my-4">
              <Spinner animation="border" size="sm" aria-hidden="true" />
              <span>Loading admin console...</span>
            </div>
          )}

          {error && (
            <Alert variant="danger" role="alert">
              {error}
            </Alert>
          )}

          {!loading && !error && counts && (
            <>
              {activeSection === 'overview' && (
                <div>
                  <Row className="g-3 mb-3">
                    {STAT_LABELS.map(({ key, label }) => (
                      <Col key={key} xs={6} md={4} lg={2}>
                        <Card className="text-center shadow-sm h-100">
                          <Card.Body>
                            <div className="display-6 fw-semibold">
                              {counts[key]}
                            </div>
                            <div className="text-muted small">{label}</div>
                          </Card.Body>
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  {siteStats && (
                    <Row className="g-3 mb-4">
                      <Col xs={6} md={4} lg={3}>
                        <Card className="text-center border-secondary-subtle h-100">
                          <Card.Body>
                            <div className="h3 fw-semibold mb-1">
                              {siteStats.totalVisits}
                            </div>
                            <div className="text-muted small">
                              Total Visits
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                      <Col xs={6} md={4} lg={3}>
                        <Card className="text-center border-secondary-subtle h-100">
                          <Card.Body>
                            <div className="h3 fw-semibold mb-1">
                              {siteStats.todayVisits}
                            </div>
                            <div className="text-muted small">
                              Today&apos;s Visits
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                      <Col xs={12} md={4} lg={3}>
                        <Card className="text-center border-secondary-subtle h-100">
                          <Card.Body>
                            <div className="h3 fw-semibold mb-1">
                              {siteStats.onlineUsers}
                            </div>
                            <div className="text-muted small">
                              Online Users (5m)
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    </Row>
                  )}

                  <Card className="shadow-sm">
                    <Card.Body className="d-flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveSection('approval')}
                      >
                        Review Pending Posts ({counts.pending_posts})
                      </Button>
                      <Button
                        type="button"
                        variant="outline-dark"
                        size="sm"
                        onClick={() => setActiveSection('users')}
                      >
                        Manage Users &amp; Roles
                      </Button>
                      <Button
                        type="button"
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => setActiveSection('clubs')}
                      >
                        Manage Clubs &amp; Reps
                      </Button>
                    </Card.Body>
                  </Card>
                </div>
              )}

              {activeSection === 'approval' && (
                <ApprovalQueue onChanged={loadAdminData} />
              )}

              {activeSection === 'users' && (
                <UsersManager
                  users={users}
                  clubs={clubs}
                  currentUserId={user?.id}
                  onChanged={loadAdminData}
                />
              )}

              {activeSection === 'clubs' && (
                <ClubsManager
                  clubs={clubs}
                  campuses={campuses}
                  users={users}
                  onChanged={loadAdminData}
                />
              )}

              {activeSection === 'campuses' && (
                <StructureManager
                  title="Campuses"
                  singular="Campus"
                  endpoint="/api/admin/campuses"
                  items={campuses}
                  onChanged={loadAdminData}
                />
              )}

              {activeSection === 'categories' && (
                <StructureManager
                  title="Categories"
                  singular="Category"
                  endpoint="/api/admin/categories"
                  items={categories}
                  onChanged={loadAdminData}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
