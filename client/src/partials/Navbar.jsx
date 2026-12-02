import {
  Badge,
  Button,
  Container,
  Nav,
  Navbar as BootstrapNavbar,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function Navbar({
  user,
  authLoading,
  savedCount = 0,
  onLogout,
}) {
  return (
    <BootstrapNavbar bg="dark" variant="dark" expand="md" className="mb-4">
      <Container>
        <BootstrapNavbar.Brand as={Link} to="/">
          Campus Event Hub
        </BootstrapNavbar.Brand>
        <BootstrapNavbar.Toggle aria-controls="main-nav" />
        <BootstrapNavbar.Collapse id="main-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">
              Events
            </Nav.Link>
            <Nav.Link as={Link} to="/announcements">
              Announcements
            </Nav.Link>
            <Nav.Link as={Link} to="/clubs">
              Clubs
            </Nav.Link>
            {user && (
              <Nav.Link as={Link} to="/saved">
                Saved Events
                {savedCount > 0 && (
                  <Badge bg="light" text="dark" className="ms-1">
                    {savedCount}
                  </Badge>
                )}
              </Nav.Link>
            )}
            {user && (user.role === 'club_rep' || user.role === 'admin') && (
              <Nav.Link as={Link} to="/rep">
                Club Panel
              </Nav.Link>
            )}
            {user && user.role === 'admin' && (
              <Nav.Link as={Link} to="/admin">
                Admin
              </Nav.Link>
            )}
          </Nav>

          {!authLoading && (
            <Nav className="align-items-md-center gap-2">
              {user ? (
                <>
                  <span className="navbar-text text-light">
                    {user.name}{' '}
                    <Badge bg="secondary">{user.role}</Badge>
                  </span>
                  <Button
                    type="button"
                    variant="outline-light"
                    size="sm"
                    onClick={onLogout}
                  >
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Nav.Link as={Link} to="/login">
                    Sign in
                  </Nav.Link>
                  <Button
                    as={Link}
                    to="/register"
                    variant="outline-light"
                    size="sm"
                  >
                    Create account
                  </Button>
                </>
              )}
            </Nav>
          )}
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
}
