import { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const active = Boolean(user && isSaved);
  const idleLabel = label || t('common.save');

  async function handleClick() {
    if (!user) {
      navigate('/login');
      return;
    }

    setBusy(true);
    try {
      await onToggle(eventId);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={active ? 'warning' : 'outline-secondary'}
      aria-pressed={active}
      disabled={busy}
      onClick={handleClick}
    >
      {active ? t('common.saved') : idleLabel}
      <span className="visually-hidden"> {eventTitle}</span>
    </Button>
  );
}
