import { Badge, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import SaveEventButton from './SaveEventButton.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import { getCampusBadgeProps } from '../utils/campusBadge.js';
import { formatDateTime, truncateText } from '../utils/format.js';

/**
 * One event card, used on the home page, a club's page and the saved-events page.
 *
 * - titleAs:  heading tag for the title ('h2' under the page title, 'h3' inside a section)
 * - showClub: show "Düzenleyen: <club>" (hidden on the club's own page)
 */
export default function EventCard({
  event,
  user,
  isSaved,
  onToggleSave,
  titleAs = 'h2',
  showClub = true,
}) {
  const { locale, t } = useLanguage();
  const excerpt = truncateText(event.body, 140);
  const isPastEvent =
    Boolean(event.starts_at) && new Date(event.starts_at) < new Date();

  return (
    // campus-card + campus-<slug> draw the coloured strip on top (styles/app.css)
    <Card
      as="article"
      className={`h-100 shadow-sm card-hover campus-card campus-${event.campus_slug}`}
    >
      <Card.Body className="d-flex flex-column">
        <div className="d-flex flex-wrap gap-2 mb-2">
          {event.campus_name && (
            <Badge {...getCampusBadgeProps(event.campus_slug)}>
              {event.campus_name}
            </Badge>
          )}
          {event.category_name && (
            <Badge bg="light" text="dark" className="border">
              {event.category_name}
            </Badge>
          )}
          <Badge
            bg={event.open_to_non_members ? 'info' : 'secondary'}
            text={event.open_to_non_members ? 'dark' : undefined}
          >
            {event.open_to_non_members
              ? t('common.openToAll')
              : t('common.membersOnly')}
          </Badge>
          {isPastEvent && (
            <Badge bg="warning" text="dark">
              {t('common.pastEvent')}
            </Badge>
          )}
        </div>

        <Card.Title as={titleAs} className="h5 mb-2">
          <Link
            to={`/events/${event.slug}`}
            className="text-decoration-none text-dark"
          >
            {event.title}
          </Link>
        </Card.Title>

        <div className="small text-muted mb-2">
          <div>
            <strong>{t('home.when')}</strong>{' '}
            {event.starts_at ? (
              <time dateTime={event.starts_at}>
                {formatDateTime(event.starts_at, locale)}
              </time>
            ) : (
              t('common.dateTba')
            )}
          </div>
          {event.venue && (
            <div>
              <strong>{t('home.where')}</strong> {event.venue}
            </div>
          )}
          {showClub && (
            <div>
              <strong>{t('home.hostedBy')}</strong>{' '}
              <Link
                to={`/clubs/${event.club_slug}`}
                className="text-decoration-none"
              >
                {event.club_name}
              </Link>
            </div>
          )}
        </div>

        {excerpt && (
          <Card.Text className="text-muted small mb-0">{excerpt}</Card.Text>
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
          {t('home.viewDetails')}
          <span className="visually-hidden"> — {event.title}</span>
        </Link>

        <SaveEventButton
          eventId={event.id}
          eventTitle={event.title}
          user={user}
          isSaved={isSaved}
          onToggle={onToggleSave}
        />
      </Card.Footer>
    </Card>
  );
}
