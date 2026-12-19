import { useState } from 'react';
import {
  Badge,
  Button,
  Container,
  Nav,
  Navbar as BootstrapNavbar,
} from 'react-bootstrap';
import { Link, NavLink } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import AdminBar from './AdminBar.jsx';

export default function Navbar({
  user,
  authLoading,
  savedCount = 0,
  pendingCount = 0,
  onLogout,
}) {
  const [expanded, setExpanded] = useState(false); // is the mobile menu open?
  const { lang, toggleLang, t } = useLanguage();
  const isAdmin = user?.role === "admin";
  const isRep = user?.role === "club_rep";
  // Admins and reps only manage, so the logo takes them to their own page
  const homePath = isAdmin ? "/admin/approval" : isRep ? "/rep" : "/";

  // Close the mobile menu after a link is clicked
  function closeMenu() {
    setExpanded(false);
  }

  return (
    <header className="position-relative mb-4">
      {/* Hidden link for keyboard users: Tab once to skip the menu */}
      <a
        href="#main-content"
        className="visually-hidden-focusable position-absolute top-0 start-0 m-2 px-3 py-2 bg-dark text-white rounded text-decoration-none z-3"
      >
        {t("app.skipToMain")}
      </a>

      <BootstrapNavbar
        variant="dark"
        expand="md"
        expanded={expanded}
        onToggle={setExpanded}
        aria-label="Primary"
        className="site-navbar"
      >
        <Container>
          {/* The logo: admins and reps to their own page, everyone else home */}
          <BootstrapNavbar.Brand
            as={Link}
            to={homePath}
            onClick={closeMenu}
          >
            {/* Calendar icon drawn with SVG, so no image file is needed */}
            <span className="brand-mark" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 11h18" />
              </svg>
            </span>
            {t("app.brand")}
          </BootstrapNavbar.Brand>
          <BootstrapNavbar.Toggle
            aria-controls="main-nav"
            aria-label={t("app.toggleNav")}
          />
          <BootstrapNavbar.Collapse id="main-nav">
            <Nav className="me-auto">
              {/* Public pages; admins and reps only see their management pages */}
              {!isAdmin && !isRep && (
                <>
                  <Nav.Link as={NavLink} to="/" end onClick={closeMenu}>
                    {t("nav.events")}
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/announcements" onClick={closeMenu}>
                    {t("nav.announcements")}
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/clubs" onClick={closeMenu}>
                    {t("nav.clubs")}
                  </Nav.Link>
                </>
              )}
              {/* Links that only some users see */}
              {user?.role === "student" && (
                <Nav.Link as={NavLink} to="/saved" onClick={closeMenu}>
                  {t("nav.saved")}
                  {savedCount > 0 && (
                    <Badge bg="light" text="dark" className="ms-1">
                      {savedCount}
                    </Badge>
                  )}
                </Nav.Link>
              )}
              {isRep && (
                <Nav.Link as={NavLink} to="/rep" onClick={closeMenu}>
                  {t("nav.rep")}
                </Nav.Link>
              )}
            </Nav>

            <Nav className="navbar-auth-actions align-items-md-center gap-2">
              {/* TR/EN language switch */}
              <Button
                type="button"
                variant="outline-warning"
                size="sm"
                className="fw-semibold"
                onClick={toggleLang}
                title={
                  lang === "tr" ? t("nav.switchToEn") : t("nav.switchToTr")
                }
                aria-label={
                  lang === "tr" ? t("nav.switchToEn") : t("nav.switchToTr")
                }
              >
                {lang.toUpperCase()}
              </Button>

              {/* Logged in: name + logout. Logged out: login + register. */}
              {!authLoading &&
                (user ? (
                  <>
                    <span className="navbar-text text-light">
                      {user.name}{" "}
                      <Badge bg="secondary">{t(`roles.${user.role}`)}</Badge>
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
                      {t("nav.logout")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Nav.Link as={NavLink} to="/login" onClick={closeMenu}>
                      {t("nav.signIn")}
                    </Nav.Link>
                    <Button
                      as={Link}
                      to="/register"
                      variant="outline-light"
                      size="sm"
                      onClick={closeMenu}
                    >
                      {t("nav.register")}
                    </Button>
                  </>
                ))}
            </Nav>
          </BootstrapNavbar.Collapse>
        </Container>
      </BootstrapNavbar>

      {/* Admins get a second bar with all their pages */}
      {isAdmin && <AdminBar pendingCount={pendingCount} />}
    </header>
  );
}
