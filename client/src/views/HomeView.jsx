import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import SaveEventButton from '../components/SaveEventButton.jsx';

function truncateText(text, maxLength = 140) {
  if (!text) {
    return '';
  }
  const normalized = text.trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

function formatEventDate(value) {
  if (!value) {
    return 'Date to be announced';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date to be announced';
  }
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatShortDate(value) {
  if (!value) {
    return 'Recently';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  return date.toLocaleDateString(undefined, {
    dateStyle: 'medium',
  });
}

export default function HomeView({
  user = null,
  savedEventIds = new Set(),
  onToggleSave,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCampus = searchParams.get('campus') || '';
  const selectedCategory = searchParams.get('category') || '';

  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [latestAnnouncements, setLatestAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadFilterOptions() {
      try {
        const [campusesRes, categoriesRes] = await Promise.all([
          apiFetch('/api/campuses'),
          apiFetch('/api/categories'),
        ]);
        if (campusesRes.ok) {
          const campusesData = await campusesRes.json();
          if (!cancelled) {
            setCampuses(campusesData.campuses || []);
          }
        }
        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          if (!cancelled) {
            setCategories(categoriesData.categories || []);
          }
        }
      } catch {
        // Filter metadata failure should not block loading events
      }
    }

    loadFilterOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadLatestAnnouncements() {
      try {
        const res = await apiFetch('/api/announcements?limit=3');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setLatestAnnouncements(data.announcements || []);
          }
        }
      } catch {
        // Keep homepage events functional if latest announcements fetch fails
      } finally {
        if (!cancelled) {
          setAnnouncementsLoading(false);
        }
      }
    }

    loadLatestAnnouncements();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams();
        if (selectedCampus) {
          query.set('campus', selectedCampus);
        }
        if (selectedCategory) {
          query.set('category', selectedCategory);
        }

        const queryString = query.toString();
        const res = await apiFetch(
          queryString ? `/api/events?${queryString}` : '/api/events',
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setEvents(data.events || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load upcoming events.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [selectedCampus, selectedCategory]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
  }

  const hasActiveFilters = Boolean(selectedCampus || selectedCategory);

  return (
    <div>
      <div className="mb-4">
        <h1 className="mb-2">Upcoming Campus Events</h1>
        <p className="text-muted mb-0">
          Discover approved student club events across Samsun University
          campuses.
        </p>
      </div>

      <search
        aria-label="Filter upcoming events"
        className="bg-white border rounded p-3 mb-4 shadow-sm"
      >
        <Row className="g-3 align-items-end">
          <Col xs={12} lg={7}>
            <div className="form-label fw-semibold mb-2">Campus</div>
            <div
              className="d-flex flex-wrap gap-2"
              role="group"
              aria-label="Filter events by campus"
            >
              <Button
                type="button"
                size="sm"
                variant={selectedCampus === '' ? 'dark' : 'outline-dark'}
                aria-pressed={selectedCampus === ''}
                onClick={() => updateFilter('campus', '')}
              >
                All Campuses
              </Button>
              {campuses.map((campus) => {
                const isSelected = selectedCampus === campus.slug;
                return (
                  <Button
                    key={campus.id}
                    type="button"
                    size="sm"
                    variant={isSelected ? 'primary' : 'outline-secondary'}
                    aria-pressed={isSelected}
                    onClick={() => updateFilter('campus', campus.slug)}
                  >
                    {campus.name}
                  </Button>
                );
              })}
            </div>
          </Col>

          <Col xs={12} sm={8} lg={3}>
            <Form.Group controlId="home-category-filter">
              <Form.Label className="fw-semibold">Category</Form.Label>
              <Form.Select
                size="sm"
                value={selectedCategory}
                onChange={(e) => updateFilter('category', e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>

          <Col xs={12} sm={4} lg={2} className="d-grid">
            {hasActiveFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </Col>
        </Row>
      </search>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>Loading upcoming events...</span>
        </div>
      )}

      {!loading && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && events.length === 0 && (
        <Alert variant="light" className="border" role="status">
          <div className="fw-semibold mb-1">No upcoming events found.</div>
          <p className="mb-0 text-muted">
            {hasActiveFilters
              ? 'Try changing or clearing your campus and category filters.'
              : 'Approved upcoming club events will appear here once published.'}
          </p>
        </Alert>
      )}

      {!loading && !error && events.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {events.map((event) => {
            const badgeProps = getCampusBadgeProps(event.campus_slug);
            const excerpt = truncateText(event.body, 140);

            return (
              <Col key={event.id}>
                <Card as="article" className="h-100 shadow-sm card-hover">
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <Badge {...badgeProps}>{event.campus_name}</Badge>
                      {event.category_name && (
                        <Badge bg="light" text="dark" className="border">
                          {event.category_name}
                        </Badge>
                      )}
                      <Badge
                        bg={
                          event.open_to_non_members
                            ? 'info'
                            : 'secondary'
                        }
                        text={event.open_to_non_members ? 'dark' : undefined}
                      >
                        {event.open_to_non_members
                          ? 'Open to non-members'
                          : 'Members only'}
                      </Badge>
                    </div>

                    <Card.Title as="h2" className="h5 mb-2">
                      <Link
                        to={`/events/${event.slug}`}
                        className="text-decoration-none text-dark"
                      >
                        {event.title}
                      </Link>
                    </Card.Title>

                    <div className="small text-muted mb-2">
                      <div>
                        <strong>When:</strong> {formatEventDate(event.starts_at)}
                      </div>
                      {event.venue && (
                        <div>
                          <strong>Where:</strong> {event.venue}
                        </div>
                      )}
                      <div>
                        <strong>Hosted by:</strong>{' '}
                        <Link
                          to={`/clubs/${event.club_slug}`}
                          className="text-decoration-none"
                        >
                          {event.club_name}
                        </Link>
                      </div>
                    </div>

                    {excerpt && (
                      <Card.Text className="text-muted small mb-0">
                        {excerpt}
                      </Card.Text>
                    )}
                  </Card.Body>

                  <Card.Footer
                    as="footer"
                    className="bg-transparent border-top-0 pt-0 d-flex flex-wrap justify-content-between align-items-center gap-2"
                  >
                    <Link
                      to={`/events/${event.slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View details
                      <span className="visually-hidden"> for {event.title}</span>
                    </Link>

                    <SaveEventButton
                      eventId={event.id}
                      eventTitle={event.title}
                      user={user}
                      isSaved={savedEventIds.has(event.id)}
                      onToggle={onToggleSave}
                    />
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <section
        aria-labelledby="latest-announcements-heading"
        className="mt-5 pt-4 border-top"
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 id="latest-announcements-heading" className="h4 mb-0">
            Latest Announcements
          </h2>
          <Link to="/announcements" className="btn btn-outline-secondary btn-sm">
            View all announcements
          </Link>
        </div>

        {!announcementsLoading && latestAnnouncements.length === 0 && (
          <p className="text-muted mb-0">
            No club announcements published yet.
          </p>
        )}

        {!announcementsLoading && latestAnnouncements.length > 0 && (
          <Row xs={1} md={3} className="g-3">
            {latestAnnouncements.map((item) => {
              const badgeProps = item.campus_slug
                ? getCampusBadgeProps(item.campus_slug)
                : null;
              const excerpt = truncateText(item.body, 100);

              return (
                <Col key={item.id}>
                  <Card as="article" className="h-100">
                    <Card.Body className="d-flex flex-column">
                      <div className="d-flex flex-wrap gap-2 mb-2">
                        {item.campus_name ? (
                          <Badge {...badgeProps}>{item.campus_name}</Badge>
                        ) : (
                          <Badge bg="secondary">All Campuses</Badge>
                        )}
                      </div>

                      <Card.Title as="h3" className="h6 mb-1">
                        <Link
                          to={`/announcements/${item.slug}`}
                          className="text-decoration-none text-dark"
                        >
                          {item.title}
                        </Link>
                      </Card.Title>

                      <div className="small text-muted mb-2">
                        {item.club_name} &middot;{' '}
                        <time dateTime={item.created_at}>
                          {formatShortDate(item.created_at)}
                        </time>
                      </div>

                      {excerpt && (
                        <Card.Text className="text-muted small mb-0">
                          {excerpt}
                        </Card.Text>
                      )}
                    </Card.Body>

                    <Card.Footer
                      as="footer"
                      className="bg-transparent border-top-0 pt-0"
                    >
                      <Link
                        to={`/announcements/${item.slug}`}
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                      >
                        Read more
                        <span className="visually-hidden">
                          {' '}
                          about {item.title}
                        </span>
                      </Link>
                    </Card.Footer>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </section>
    </div>
  );
}
