// Small text and date helpers shared by the pages.

/** Date and time, e.g. "26 Ara 2026 13:00". style: 'medium' (default) or 'full' (with weekday). */
export function formatDateTime(value, locale, fallback = '', style = 'medium') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString(locale, { dateStyle: style, timeStyle: 'short' });
}

/** Date only, e.g. "26 Ara 2026". style: 'medium' (default) or 'long'. */
export function formatDate(value, locale, fallback = '', style = 'medium') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(locale, { dateStyle: style });
}

/** Cut long text for cards: "first 140 characters..." */
export function truncateText(text, maxLength) {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength).trimEnd()}...`;
}

/** Split a post body into paragraphs at its line breaks. */
export function splitParagraphs(text) {
  if (!text) return [];
  return text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Bootstrap badge colour and label for a post status (draft, pending, published, rejected). */
export function getStatusBadgeProps(status, t) {
  switch (status) {
    case 'published':
      return { bg: 'success', label: t('status.published') };
    case 'pending':
      return { bg: 'warning', text: 'dark', label: t('status.pending') };
    case 'rejected':
      return { bg: 'danger', label: t('status.rejected') };
    default:
      return { bg: 'secondary', label: t('status.draft') };
  }
}
