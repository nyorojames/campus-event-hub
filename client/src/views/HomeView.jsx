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

export default function HomeView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCampus = searchParams.get('campus') || '';
  const selectedCategory = searchParams.get('category') || '';

  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
        className="bg-light border rounded p-3 mb-4"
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
          <Spinner animation="border" size="sm" />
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
                <Card as="article" className="h-100 shadow-sm">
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
                        <strong>Hosted by:</strong> {event.club_name}
                      </div>
                    </div>

                    {excerpt && (
                      <Card.Text className="text-muted small mb-0">
                        {excerpt}
                      </Card.Text>
                    )}
                  </Card.Body>

                  <Card.Footer as="footer" className="bg-transparent border-top-0 pt-0">
                    <Link
                      to={`/events/${event.slug}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View details
                      <span className="visually-hidden"> for {event.title}</span>
                    </Link>
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
}
