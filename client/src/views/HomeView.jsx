import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Row, Spinner } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import EventCard from '../components/EventCard.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import FilterBar from '../components/FilterBar.jsx';
import { formatDate, truncateText } from '../utils/format.js';

// Home page: upcoming events (with filters) and the 3 newest announcements
export default function HomeView({
  user = null,
  savedEventIds = new Set(),
  onToggleSave,
}) {
  const { locale, t } = useLanguage();
  // FilterBar writes ?campus= and ?category= into the URL; this page only reads them
  const [searchParams] = useSearchParams();
  const selectedCampus = searchParams.get("campus") || "";
  const selectedCategory = searchParams.get("category") || "";

  // Page data and loading/error state
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [latestAnnouncements, setLatestAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);

  // Load the 3 newest announcements once, when the page opens
  useEffect(() => {
    let cancelled = false;

    async function loadLatestAnnouncements() {
      try {
        const res = await apiFetch("/api/announcements?limit=3");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setLatestAnnouncements(data.announcements || []);
        }
      } catch {
        // Failed: the events still show, just no announcements
      } finally {
        if (!cancelled) setAnnouncementsLoading(false);
      }
    }

    loadLatestAnnouncements();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load events again every time a filter changes
  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      setLoading(true);
      setError("");

      try {
        // Build the query string from the filters
        const query = new URLSearchParams();
        if (selectedCampus) query.set("campus", selectedCampus);
        if (selectedCategory) query.set("category", selectedCategory);

        const queryString = query.toString(); // "campus=canik&category=spor"
        const res = await apiFetch(
          queryString ? `/api/events?${queryString}` : "/api/events",
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) setEvents(data.events || []);
      } catch (err) {
        if (!cancelled) setError(err.message || t("home.loadError"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [selectedCampus, selectedCategory, t]);

  const hasActiveFilters = Boolean(selectedCampus || selectedCategory);

  return (
    <div>
      <header className="hero">
        <span className="hero-eyebrow">{t("home.eyebrow")}</span>
        <h1>{t("home.title")}</h1>
        <p>{t("home.subtitle")}</p>
      </header>

      <FilterBar label={t("home.filterAria")} campusLabel={t("home.campusAria")} />

      {/* Loading → error → no events → the event cards */}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-4">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          <span>{t("home.loading")}</span>
        </div>
      )}

      {!loading && error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && events.length === 0 && (
        <Alert variant="light" className="border" role="status">
          <div className="fw-semibold mb-1">{t("home.emptyTitle")}</div>
          <p className="mb-0 text-muted">
            {hasActiveFilters
              ? t("home.emptyFiltered")
              : t("home.emptyDefault")}
          </p>
        </Alert>
      )}

      {!loading && !error && events.length > 0 && (
        <Row xs={1} md={2} lg={3} className="g-4">
          {events.map((event) => (
            <Col key={event.id}>
              <EventCard
                event={event}
                user={user}
                isSaved={savedEventIds.has(event.id)}
                onToggleSave={onToggleSave}
              />
            </Col>
          ))}
        </Row>
      )}

      {/* Latest announcements */}
      <section
        aria-labelledby="latest-announcements-heading"
        className="mt-5 pt-4 border-top"
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 id="latest-announcements-heading" className="h4 mb-0">
            {t("home.latestAnnouncements")}
          </h2>
          <Link
            to="/announcements"
            className="btn btn-outline-secondary btn-sm"
          >
            {t("home.viewAllAnnouncements")}
          </Link>
        </div>

        {!announcementsLoading && latestAnnouncements.length === 0 && (
          <p className="text-muted mb-0">{t("home.noAnnouncements")}</p>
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
                  <Card as="article" className="h-100 card-hover">
                    <Card.Body className="d-flex flex-column">
                      <div className="d-flex flex-wrap gap-2 mb-2">
                        {item.campus_name ? (
                          <Badge {...badgeProps}>{item.campus_name}</Badge>
                        ) : (
                          <Badge bg="secondary">
                            {t("common.allCampuses")}
                          </Badge>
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
                        {item.club_name} &middot;{" "}
                        <time dateTime={item.created_at}>
                          {formatDate(
                            item.created_at,
                            locale,
                            t("common.recently"),
                          )}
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
                        {t("home.readMore")}
                        <span className="visually-hidden"> — {item.title}</span>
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
