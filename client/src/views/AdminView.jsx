import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import CategoryManager from '../components/admin/CategoryManager.jsx';
import ClubsManager from '../components/admin/ClubsManager.jsx';
import ApprovalQueue from '../components/admin/ApprovalQueue.jsx';
import UsersManager from '../components/admin/UsersManager.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import './AdminView.css';

// The count cards on the overview, in this order
const STAT_KEYS = [
  'campuses',
  'categories',
  'clubs',
  'users',
  'pending_posts',
];

// Admin Console (/admin): a sidebar menu and one section at a time.
// siteStats comes from App (useSiteStats) and updates every 30 seconds.
export default function AdminView({ user, siteStats, onLogout }) {
  const { lang, toggleLang, t } = useLanguage();
  // Which menu item is open
  const [activeSection, setActiveSection] = useState('overview');
  // The data for all sections
  const [counts, setCounts] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load all admin data with 5 requests at the same time.
  // Called when the page opens and again after every change.
  const loadAdminData = useCallback(async () => {
    const [
      overviewRes,
      campusesRes,
      categoriesRes,
      clubsRes,
      usersRes,
    ] = await Promise.all([
      apiFetch('/api/admin/overview'),
      apiFetch('/api/campuses'),
      apiFetch('/api/categories'),
      apiFetch('/api/admin/clubs'),
      apiFetch('/api/admin/users'),
    ]);

    const [
      overviewData,
      campusesData,
      categoriesData,
      clubsData,
      usersData,
    ] = await Promise.all([
      overviewRes.json(),
      campusesRes.json(),
      categoriesRes.json(),
      clubsRes.json(),
      usersRes.json(),
    ]);

    // Stop at the first request that failed
    const failed = [
      [overviewRes, overviewData],
      [campusesRes, campusesData],
      [categoriesRes, categoriesData],
      [clubsRes, clubsData],
      [usersRes, usersData],
    ].find(([res]) => !res.ok);

    if (failed) {
      throw new Error(failed[1].error || `HTTP ${failed[0].status}`);
    }

    setCounts(overviewData.counts);
    setCampuses(campusesData.campuses || []);
    setCategories(categoriesData.categories || []);
    setClubs(clubsData.clubs || []);
    setUsers(usersData.users || []);
  }, []);

  // Load the data once, when the page opens
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadAdminData();
      } catch (err) {
        if (!cancelled) setError(err.message || '__fallback__');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [loadAdminData]);

  // Sidebar menu items; badge = the number shown next to the name
  const navItems = [
    { id: 'overview', label: t('admin.nav.overview'), badge: null },
    {
      id: 'approval',
      label: t('admin.nav.approval'),
      badge: counts?.pending_posts ?? 0,
      highlight: (counts?.pending_posts ?? 0) > 0,
    },
    { id: 'users', label: t('admin.nav.users'), badge: users.length },
    { id: 'clubs', label: t('admin.nav.clubs'), badge: clubs.length },
    { id: 'campuses', label: t('admin.nav.campuses'), badge: campuses.length },
    {
      id: 'categories',
      label: t('admin.nav.categories'),
      badge: categories.length,
    },
  ];

  const sectionTitle = t(`admin.nav.${activeSection}`);
  const sectionSubtitle = t(`admin.sub.${activeSection}`);

  return (
    <div className="d-flex flex-column min-vh-100">
      <header className="bg-dark text-white border-bottom border-secondary py-2 px-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <Badge bg="warning" text="dark">
              {t('admin.badge')}
            </Badge>
            <span className="fw-semibold">{t('admin.headerTitle')}</span>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <Button
              type="button"
              variant="outline-info"
              size="sm"
              className="fw-semibold"
              onClick={toggleLang}
              title={
                lang === 'tr' ? t('nav.switchToEn') : t('nav.switchToTr')
              }
              aria-label={
                lang === 'tr' ? t('nav.switchToEn') : t('nav.switchToTr')
              }
            >
              {lang.toUpperCase()}
            </Button>
            {user && (
              <span className="small text-light me-1">{user.name}</span>
            )}
            <Link to="/" className="btn btn-outline-light btn-sm">
              {t('admin.publicSite')}
            </Link>
            <Button
              type="button"
              variant="outline-warning"
              size="sm"
              onClick={onLogout}
            >
              {t('nav.logout')}
            </Button>
          </div>
        </div>
      </header>

      <div className="d-flex flex-column flex-lg-row flex-grow-1">
        {/* Sidebar menu */}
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

        {/* The open section */}
        <main
          id="main-content"
          className="admin-console-main flex-grow-1 bg-body-tertiary p-3 p-md-4"
        >
          <div className="mb-4">
            <h1 className="h3 mb-1">{sectionTitle}</h1>
            <p className="text-muted mb-0">{sectionSubtitle}</p>
          </div>

          {loading && (
            <div className="d-flex align-items-center gap-2 text-muted my-4">
              <Spinner animation="border" size="sm" aria-hidden="true" />
              <span>{t('admin.loading')}</span>
            </div>
          )}

          {error && (
            <Alert variant="danger" role="alert">
              {error === '__fallback__' ? t('app.serverError') : error}
            </Alert>
          )}

          {!loading && !error && counts && (
            <>
              {activeSection === 'overview' && (
                <div>
                  <h2 className="h6 text-uppercase text-muted mb-2">
                    {t('admin.stat.platformHeading')}
                  </h2>
                  <Row className="g-3 mb-4">
                    {STAT_KEYS.map((key) => (
                      <Col key={key} xs={6} md={4} lg={2}>
                        <Card className="text-center shadow-sm border-top border-primary border-3 h-100">
                          <Card.Body>
                            <div className="display-6 fw-semibold">
                              {counts[key]}
                            </div>
                            <div className="text-muted small">
                              {t(`admin.stat.${key}`)}
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  {/* Visitor numbers (same as the footer) */}
                  {siteStats && (
                    <>
                      <h2 className="h6 text-uppercase text-muted mb-2">
                        {t('admin.stat.visitsHeading')}
                      </h2>
                      <Row className="g-3 mb-4">
                        <Col xs={6} md={4} lg={3}>
                          <Card className="text-center border-secondary-subtle shadow-sm h-100">
                            <Card.Body>
                              <div className="h3 fw-semibold mb-1">
                                {siteStats.totalVisits}
                              </div>
                              <div className="text-muted small">
                                {t('admin.stat.totalVisits')}
                              </div>
                            </Card.Body>
                          </Card>
                        </Col>
                        <Col xs={6} md={4} lg={3}>
                          <Card className="text-center border-secondary-subtle shadow-sm h-100">
                            <Card.Body>
                              <div className="h3 fw-semibold mb-1">
                                {siteStats.todayVisits}
                              </div>
                              <div className="text-muted small">
                                {t('admin.stat.todayVisits')}
                              </div>
                            </Card.Body>
                          </Card>
                        </Col>
                        <Col xs={12} md={4} lg={3}>
                          <Card className="text-center border-secondary-subtle shadow-sm h-100">
                            <Card.Body>
                              <div className="h3 fw-semibold mb-1">
                                {siteStats.onlineUsers}
                              </div>
                              <div className="text-muted small">
                                {t('admin.stat.onlineUsers')}
                              </div>
                            </Card.Body>
                          </Card>
                        </Col>
                      </Row>
                    </>
                  )}

                  <Card className="shadow-sm">
                    <Card.Body className="d-flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveSection('approval')}
                      >
                        {t('admin.quick.review', {
                          count: counts.pending_posts,
                        })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline-dark"
                        size="sm"
                        onClick={() => setActiveSection('users')}
                      >
                        {t('admin.quick.users')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => setActiveSection('clubs')}
                      >
                        {t('admin.quick.clubs')}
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
                <Card className="shadow-sm">
                  <Card.Body>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <h2 className="h5 mb-0">
                        {t('admin.structure.campus.title')}
                      </h2>
                      <Badge bg="secondary">
                        {t('admin.campuses.staticBadge')}
                      </Badge>
                    </div>

                    <Alert variant="info" className="small mb-3">
                      {t('admin.campuses.readOnlyNote')}
                    </Alert>

                    <div className="table-responsive border rounded bg-white">
                      <Table bordered hover size="sm" className="align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th scope="col">{t('common.name')}</th>
                            <th scope="col">{t('common.slug')}</th>
                            <th scope="col" className="text-end">
                              {t('admin.campuses.clubCount')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {campuses.length === 0 ? (
                            <tr>
                              <td
                                colSpan={3}
                                className="text-center text-muted py-3"
                              >
                                {t('admin.structure.campus.empty')}
                              </td>
                            </tr>
                          ) : (
                            campuses.map((campus) => {
                              const campusClubsCount = clubs.filter(
                                (c) => Number(c.campus_id) === Number(campus.id)
                              ).length;
                              return (
                                <tr key={campus.id}>
                                  <th scope="row" className="fw-semibold">
                                    {campus.name}
                                  </th>
                                  <td>
                                    <code>{campus.slug}</code>
                                  </td>
                                  <td className="text-end">
                                    <Badge bg="info" text="dark">
                                      {campusClubsCount}
                                    </Badge>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </Card.Body>
                </Card>
              )}

              {activeSection === 'categories' && (
                <CategoryManager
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
