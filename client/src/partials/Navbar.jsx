import { Container, Nav, Navbar as BootstrapNavbar } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function Navbar() {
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
          </Nav>
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
}
