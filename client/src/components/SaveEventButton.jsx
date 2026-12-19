import { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// "Kaydet" / "Kaydedildi" button on event cards and the event page
export default function SaveEventButton({
  eventId,
  eventTitle,
  user,
  isSaved,
  onToggle,
  label,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  // Only students save events: hide the button for reps and admins
  // (logged-out visitors still see it; clicking sends them to the login page)
  if (user && user.role !== 'student') {
    return null;
  }

  const active = Boolean(user && isSaved); // yellow "Kaydedildi" only if logged in AND saved
  const idleLabel = label || t("common.save");

  // Not logged in → login page. Logged in → save or unsave.
  async function handleClick() {
    if (!user) {
      navigate("/login", {
        // go to login, remember where you were
        state: { from: `${location.pathname}${location.search}` },
      });
      return;
    }

    setBusy(true); // disable the button (no double clicks)
    try {
      await onToggle(eventId); // ask App to save/unsave
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "warning" : "outline-secondary"}
      aria-pressed={active}
      disabled={busy}
      onClick={handleClick}
    >
      {active ? t("common.saved") : idleLabel}
      <span className="visually-hidden"> {eventTitle}</span>
    </Button>
  );
}
