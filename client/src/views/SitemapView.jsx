import { useEffect, useState } from 'react';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// The order the sections appear in. Each key matches a group returned by GET /api/sitemap.
const GROUP_ORDER = [
  'events',
  'announcements',
  'clubs',
  'albums',
  'campuses',
  'categories',
];

/**
 * HTML sitemap for visitors (/sitemap).
 * The links come from the database through GET /api/sitemap, so a newly
 * published event or new album appears here without changing any code.
 */
export default function SitemapView() {
  const { t } = useLanguage();
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    apiFetch('/api/sitemap')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        if (!cancelled) setGroups(data.groups);
      })
      .catch(() => {
        if (!cancelled) setError(t('sitemap.loadError'));
      });

    return () => {
      cancelled = true;
    };
  }, [t]);

  // Fixed pages are always shown, even before the database answers
  const mainPages = [
    { name: t('nav.events'), path: '/' },
    { name: t('nav.announcements'), path: '/announcements' },
    { name: t('nav.clubs'), path: '/clubs' },
  ];

  return (
    <div>
      <header className="page-header">
        <h1>{t('sitemap.title')}</h1>
        <p className="text-muted mb-0">{t('sitemap.subtitle')}</p>
      </header>

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      <Row xs={1} md={2} lg={3} className="g-4">
        <Col>
          <SitemapSection title={t('sitemap.group.pages')} links={mainPages} />
        </Col>

        {!groups && !error && (
          <Col className="d-flex align-items-center gap-2 text-muted">
            <Spinner animation="border" size="sm" aria-hidden="true" />
            <span>{t('sitemap.loading')}</span>
          </Col>
        )}

        {groups &&
          GROUP_ORDER.map((key) => (
            <Col key={key}>
              <SitemapSection
                title={t(`sitemap.group.${key}`)}
                links={groups[key] || []}
                emptyText={t('sitemap.empty')}
              />
            </Col>
          ))}
      </Row>

      <p className="small text-muted mt-4 mb-0">
        <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">
          {t('sitemap.xmlLink')}
        </a>
      </p>
    </div>
  );
}

function SitemapSection({ title, links, emptyText }) {
  return (
    <section className="sitemap-section h-100">
      <h2 className="h6 text-uppercase">
        {title} <span className="text-muted fw-normal">({links.length})</span>
      </h2>
      {links.length === 0 ? (
        <p className="small text-muted mb-0">{emptyText}</p>
      ) : (
        <ul className="list-unstyled mb-0">
          {links.map((link) => (
            <li key={link.path}>
              <Link to={link.path}>{link.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
