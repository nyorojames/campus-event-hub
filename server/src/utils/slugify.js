// Turkish letter → plain English letter
const TURKISH_CHAR_MAP = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  i: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

const MAX_BASE_SLUG_LENGTH = 80;

// Clean a slug from the URL (" Canik " → "canik"); empty → null
export function cleanSlug(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }
  return value.trim().toLowerCase();
}

// Title → slug: "Kış Futsal Turnuvası!" → "kis-futsal-turnuvasi"
export function slugify(text, fallback = 'post') {
  const input = String(text ?? '');

  // Replace Turkish letters first (toLowerCase() handles 'İ' badly)
  const transliterated = input.replace(
    /[çÇğĞıIİiöÖşŞüÜ]/g,
    (ch) => TURKISH_CHAR_MAP[ch]
  );

  const cleaned = transliterated
    .toLowerCase()
    // Remove accents from other letters (é → e)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    // Spaces and symbols → one hyphen
    .replace(/[^a-z0-9]+/g, '-')
    // No hyphen at the start or end, max 80 characters
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_BASE_SLUG_LENGTH)
    .replace(/-+$/, '');

  // Title was only symbols? Use the fallback (e.g. 'post')
  return cleaned || fallback;
}

// Slug that is not used yet: "bahar-senligi", then "bahar-senligi-2", "-3", ...
// slugExists is the check for that table (e.g. postSlugExists)
export async function generateUniqueSlug(title, slugExists, { fallback = 'post' } = {}) {
  const base = slugify(title, fallback);
  if (!(await slugExists(base))) {
    return base;
  }

  for (let suffix = 2; ; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!(await slugExists(candidate))) {
      return candidate;
    }
  }
}
