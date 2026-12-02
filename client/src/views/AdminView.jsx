import { useCallback, useEffect, useState } from 'react';
import { Alert, Card, Col, Row, Spinner, Tab, Tabs } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import StructureManager from '../components/admin/StructureManager.jsx';
import ClubsManager from '../components/admin/ClubsManager.jsx';
import ApprovalQueue from '../components/admin/ApprovalQueue.jsx';

const STAT_LABELS = [
  { key: 'campuses', label: 'Campuses' },
  { key: 'categories', label: 'Categories' },
  { key: 'clubs', label: 'Clubs' },
  { key: 'users', label: 'Users' },
  { key: 'pending_posts', label: 'Pending Posts' },
];

export default function AdminView() {
  const [counts, setCounts] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    const [overviewRes, campusesRes, categoriesRes, clubsRes, usersRes] =
      await Promise.all([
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
    return () => {
      cancelled = true;
    };
  }, [loadAdminData]);

  return (
    <div>
      <h1 className="mb-2">Admin Panel</h1>
      <p className="text-muted mb-4">
        Manage campuses, categories, student clubs, and club representatives.
      </p>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>Loading admin panel...</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && counts && (
        <>
          <Row className="g-3 mb-4">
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

          <Tabs
            defaultActiveKey="approval"
            id="admin-management-tabs"
            className="mb-4"
          >
            <Tab
              eventKey="approval"
              title={`Approval Queue (${counts.pending_posts})`}
            >
              <ApprovalQueue onChanged={loadAdminData} />
            </Tab>

            <Tab eventKey="clubs" title={`Clubs & Reps (${clubs.length})`}>
              <ClubsManager
                clubs={clubs}
                campuses={campuses}
                users={users}
                onChanged={loadAdminData}
              />
            </Tab>

            <Tab eventKey="campuses" title={`Campuses (${campuses.length})`}>
              <StructureManager
                title="Campuses"
                singular="Campus"
                endpoint="/api/admin/campuses"
                items={campuses}
                onChanged={loadAdminData}
              />
            </Tab>

            <Tab
              eventKey="categories"
              title={`Categories (${categories.length})`}
            >
              <StructureManager
                title="Categories"
                singular="Category"
                endpoint="/api/admin/categories"
                items={categories}
                onChanged={loadAdminData}
              />
            </Tab>
          </Tabs>
        </>
      )}
    </div>
  );
}
