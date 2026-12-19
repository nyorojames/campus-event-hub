import { useLanguage } from '../i18n/LanguageContext.jsx';

// A club's Instagram and WhatsApp buttons (each only if the club has that link).
// They open in a new tab; screen readers also hear the club name and "opens in a new tab".
// short: just "Instagram" / "WhatsApp" (the clubs list), else the longer labels.
export default function ClubSocialLinks({ clubName, instagramUrl, whatsappUrl, short = false }) {
  const { t } = useLanguage();
  const hiddenText = ` — ${clubName} ${t('event.opensNewTab')}`;

  return (
    <>
      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline-secondary btn-sm"
        >
          {short ? 'Instagram' : t('event.followInstagram')}
          <span className="visually-hidden">{hiddenText}</span>
        </a>
      )}
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline-success btn-sm"
        >
          {short ? 'WhatsApp' : t('event.joinWhatsapp')}
          <span className="visually-hidden">{hiddenText}</span>
        </a>
      )}
    </>
  );
}
