import { Container } from 'react-bootstrap';
import { Route, Routes } from 'react-router-dom';
import Navbar from './partials/Navbar.jsx';
import Footer from './partials/Footer.jsx';
import HomeView from './views/HomeView.jsx';
import PlaceholderView from './views/PlaceholderView.jsx';

export default function App() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />

      <Container as="main" className="flex-grow-1">
        <Routes>
          <Route path="/" element={<HomeView />} />
          <Route
            path="/announcements"
            element={<PlaceholderView title="Announcements" />}
          />
          <Route
            path="/clubs"
            element={<PlaceholderView title="Clubs" />}
          />
        </Routes>
      </Container>

      <Footer />
    </div>
  );
}
