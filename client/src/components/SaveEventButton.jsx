import { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

export default function SaveEventButton({
  eventId,
  eventTitle,
  user,
  isSaved,
  onToggle,
  size = 'sm',
  label = 'Save',
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const active = Boolean(user && isSaved);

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
      {active ? 'Saved' : label}
      <span className="visually-hidden"> {eventTitle}</span>
    </Button>
  );
}
