import { Badge, Container, Nav } from 'react-bootstrap';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// The admin bar: a second row under the navbar, on every page, only for admins.
// pendingCount = how many posts wait for approval (the yellow number).
export default function AdminBar({ pendingCount }) {
  const { t } = useLanguage();

  return (
    <nav aria-label={t('adminBar.aria')} className="admin-bar">
      <Container>
        <Nav className="flex-wrap">
          <Nav.Link as={NavLink} to="/admin/approval">
            {t('admin.nav.approval')}
            {pendingCount > 0 && (
              <Badge bg="warning" text="dark" className="ms-1">
                {pendingCount}
              </Badge>
            )}
          </Nav.Link>
          <Nav.Link as={NavLink} to="/rep">
            {t('admin.nav.posts')}
          </Nav.Link>
          <Nav.Link as={NavLink} to="/admin/clubs">
            {t('admin.nav.clubs')}
          </Nav.Link>
          <Nav.Link as={NavLink} to="/admin/users">
            {t('admin.nav.users')}
          </Nav.Link>
          <Nav.Link as={NavLink} to="/admin/categories">
            {t('admin.nav.categories')}
          </Nav.Link>
        </Nav>
      </Container>
    </nav>
  );
}
