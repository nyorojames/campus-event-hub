import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

/**
 * Site footer. Shows the visitor counter and the online count it receives from
 * App.jsx (the pinging itself happens in utils/useSiteStats.js).
 */
export default function Footer({ stats }) {
  const { t, locale } = useLanguage();

  const formatNumber = (value) => Number(value).toLocaleString(locale);

  return (
    <footer className="site-footer mt-5">
      <Container className="py-4">
        <div className="d-flex flex-wrap justify-content-between gap-4">
          <div className="footer-about">
            <div className="footer-brand">{t('app.brand')}</div>
            <p className="mb-0">{t('footer.about')}</p>
          </div>

          <nav aria-label={t('footer.explore')}>
            <div className="footer-heading">{t('footer.explore')}</div>
            <ul className="list-unstyled mb-0">
              <li><Link to="/">{t('nav.events')}</Link></li>
              <li><Link to="/announcements">{t('nav.announcements')}</Link></li>
              <li><Link to="/clubs">{t('nav.clubs')}</Link></li>
              <li><Link to="/sitemap">{t('footer.sitemap')}</Link></li>
            </ul>
          </nav>

          <dl className="footer-stats mb-0" aria-live="polite">
            <div>
              <dt>{t('footer.totalVisits')}</dt>
              <dd>{stats ? formatNumber(stats.totalVisits) : '—'}</dd>
            </div>
            <div>
              <dt>
                <span className="online-dot" aria-hidden="true" />
                {t('footer.onlineNow')}
              </dt>
              <dd>{stats ? formatNumber(stats.onlineUsers) : '—'}</dd>
            </div>
          </dl>
        </div>

        <div className="footer-bottom">
          {t('footer.brand')} &middot; {t('footer.tagline')}
        </div>
      </Container>
    </footer>
  );
}
