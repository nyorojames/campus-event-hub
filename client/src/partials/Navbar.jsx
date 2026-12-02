import { useState } from 'react';
import {
  Badge,
  Button,
  Container,
  Nav,
  Navbar as BootstrapNavbar,
} from 'react-bootstrap';
import { Link, NavLink } from 'react-router-dom';

export default function Navbar({
  user,
  authLoading,
  savedCount = 0,
  onLogout,
}) {
  const [expanded, setExpanded] = useState(false);

  function closeMenu() {
    setExpanded(false);
  }

  return (
    <header className="position-relative">
      <a
        href="#main-content"
        className="visually-hidden-focusable position-absolute top-0 start-0 m-2 px-3 py-2 bg-dark text-white rounded text-decoration-none z-3"
      >
        Skip to main content
      </a>

      <BootstrapNavbar
        bg="dark"
        variant="dark"
        expand="md"
        expanded={expanded}
        onToggle={setExpanded}
        aria-label="Primary"
        className="mb-4"
      >
        <Container>
          <BootstrapNavbar.Brand as={Link} to="/" onClick={closeMenu}>
            Campus Event Hub
          </BootstrapNavbar.Brand>
          <BootstrapNavbar.Toggle
            aria-controls="main-nav"
            aria-label="Toggle navigation"
          />
          <BootstrapNavbar.Collapse id="main-nav">
            <Nav className="me-auto">
              <Nav.Link as={NavLink} to="/" end onClick={closeMenu}>
                Events
              </Nav.Link>
              <Nav.Link as={NavLink} to="/announcements" onClick={closeMenu}>
                Announcements
              </Nav.Link>
              <Nav.Link as={NavLink} to="/clubs" onClick={closeMenu}>
                Clubs
              </Nav.Link>
              {user && (
                <Nav.Link as={NavLink} to="/saved" onClick={closeMenu}>
                  Saved Events
                  {savedCount > 0 && (
                    <Badge bg="light" text="dark" className="ms-1">
                      {savedCount}
                    </Badge>
                  )}
                </Nav.Link>
              )}
              {user && (user.role === 'club_rep' || user.role === 'admin') && (
                <Nav.Link as={NavLink} to="/rep" onClick={closeMenu}>
                  Club Panel
                </Nav.Link>
              )}
              {user && user.role === 'admin' && (
                <Nav.Link as={NavLink} to="/admin" onClick={closeMenu}>
                  Admin
                </Nav.Link>
              )}
            </Nav>

            {!authLoading && (
              <Nav className="navbar-auth-actions align-items-md-center gap-2">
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
                      onClick={() => {
                        closeMenu();
                        onLogout();
                      }}
                    >
                      Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Nav.Link as={NavLink} to="/login" onClick={closeMenu}>
                      Sign in
                    </Nav.Link>
                    <Button
                      as={Link}
                      to="/register"
                      variant="outline-light"
                      size="sm"
                      onClick={closeMenu}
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
    </header>
  );
}
