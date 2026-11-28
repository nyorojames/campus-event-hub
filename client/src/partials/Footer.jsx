import { Container } from 'react-bootstrap';

export default function Footer() {
  return (
    <footer className="border-top mt-5 py-3 text-muted small">
      <Container className="d-flex flex-wrap justify-content-between gap-2">
        <span>Campus Event Hub — Samsun University</span>
        <span>Student events &amp; announcements</span>
      </Container>
    </footer>
  );
}
