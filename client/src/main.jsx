import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
// Bootstrap styles first, then our own CSS
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/app.css';
import App from './App.jsx';
import { LanguageProvider } from './i18n/LanguageContext.jsx';

// Start React inside <div id="root"> in index.html.
// LanguageProvider = TR/EN texts, BrowserRouter = page URLs.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </LanguageProvider>
  </StrictMode>
);
