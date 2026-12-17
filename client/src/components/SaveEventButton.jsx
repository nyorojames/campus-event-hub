import { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.jsx';

export default function SaveEventButton({
  eventId,
  eventTitle,
  user,
  isSaved,
  onToggle,
  size = 'sm',
  label,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const active = Boolean(user && isSaved); // yellow "Kaydedildi" only if logged in AND saved
  const idleLabel = label || t("common.save");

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
      size={size}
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
