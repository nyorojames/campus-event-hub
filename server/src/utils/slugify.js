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

/**
 * Clean a slug that arrives in a URL (e.g. /events/:slug or ?campus=canik):
 * trim spaces and lower-case it. Anything empty or not a string becomes null.
 */
export function cleanSlug(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }
  return value.trim().toLowerCase();
}

/**
 * Convert a Turkish or English title into a clean, URL-safe ASCII slug.
 * `fallback` is used when nothing is left after cleaning (e.g. a title of only punctuation).
 */
export function slugify(text, fallback = 'post') {
  const input = String(text ?? '');

  // Map Turkish characters BEFORE calling .toLowerCase(): JavaScript turns 'İ'.toLowerCase()
  // into 'i\u0307' (with a combining dot above) and 'I'.toLowerCase() stays ASCII 'i'.
  const transliterated = input.replace(
    /[çÇğĞıIİiöÖşŞüÜ]/g,
    (ch) => TURKISH_CHAR_MAP[ch]
  );

  const cleaned = transliterated
    .toLowerCase()
    // Decompose any remaining accented Latin characters and drop combining marks
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    // Replace punctuation and whitespace runs with a single hyphen
    .replace(/[^a-z0-9]+/g, '-')
    // Trim leading/trailing hyphens and cap length cleanly without ending in '-'
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_BASE_SLUG_LENGTH)
    .replace(/-+$/, '');

  // Guarantee a non-empty slug even if a title is only punctuation
  return cleaned || fallback;
}

/**
 * Generate a unique slug for a title by checking existing slugs via slugExists().
 * Appends -2, -3, ... when the base slug is already taken.
 * Pass { fallback: 'club' } (etc.) so an empty result is named after the resource, not 'post'.
 */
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
