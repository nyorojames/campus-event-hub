import { Badge, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { formatDate, truncateText } from '../utils/format.js';

// One announcement card (announcements page, home page, club page).
// titleAs: 'h2' or 'h3' for the title. showClub: false on the club's own page.
export default function AnnouncementCard({ announcement, titleAs = 'h2', showClub = true }) {
  const { locale, t } = useLanguage();
  const excerpt = truncateText(announcement.body, 140);
  const link = `/announcements/${announcement.slug}`;

  return (
    <Card as="article" className="h-100 shadow-sm card-hover">
      <Card.Body className="d-flex flex-column">
        {/* Campus (or "all campuses") and category */}
        <div className="d-flex flex-wrap gap-2 mb-2">
          {announcement.campus_name ? (
            <Badge {...getCampusBadgeProps(announcement.campus_slug)}>
              {announcement.campus_name}
            </Badge>
          ) : (
            <Badge bg="secondary">{t('common.allCampuses')}</Badge>
          )}
          {announcement.category_name && (
            <Badge bg="light" text="dark" className="border">
              {announcement.category_name}
            </Badge>
          )}
        </div>

        <Card.Title as={titleAs} className="h5 mb-2">
          <Link to={link} className="text-decoration-none text-dark">
            {announcement.title}
          </Link>
        </Card.Title>

        {/* When it was posted, and by which club */}
        <div className="small text-muted mb-2">
          <div>
            <strong>{t('announcements.posted')}</strong>{' '}
            <time dateTime={announcement.created_at}>
              {formatDate(announcement.created_at, locale, t('common.recently'))}
            </time>
          </div>
          {showClub && (
            <div>
              <strong>{t('announcements.by')}</strong>{' '}
              <Link to={`/clubs/${announcement.club_slug}`} className="text-decoration-none">
                {announcement.club_name}
              </Link>
            </div>
          )}
        </div>

        {excerpt && <Card.Text className="text-muted small mb-0">{excerpt}</Card.Text>}
      </Card.Body>

      <Card.Footer as="footer" className="bg-transparent border-top-0 pt-0">
        <Link to={link} className="btn btn-outline-primary btn-sm">
          {t('announcements.read')}
          <span className="visually-hidden"> — {announcement.title}</span>
        </Link>
      </Card.Footer>
    </Card>
  );
}
