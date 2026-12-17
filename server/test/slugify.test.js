import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSlug, slugify, generateUniqueSlug } from '../src/utils/slugify.js';

test('slugify handles a Turkish oral-exam title', () => {
  assert.equal(
    slugify('Yapay Zeka Çalıştayı: Işık & Gölge!'),
    'yapay-zeka-calistayi-isik-golge'
  );
});

test('slugify converts all Turkish uppercase and lowercase letters accurately', () => {
  assert.equal(slugify('ÇĞİIÖŞÜ çğıiöşü'), 'cgiiosu-cgiiosu');
});

test('slugify collapses punctuation and trims leading/trailing dashes', () => {
  assert.equal(
    slugify('  ---  Samsun   Üniversitesi!! (2026) --- '),
    'samsun-universitesi-2026'
  );
});

test('slugify falls back to "post" for empty or punctuation-only input', () => {
  assert.equal(slugify('!!! ???'), 'post');
  assert.equal(slugify(''), 'post');
  assert.equal(slugify(null), 'post');
});

test('slugify truncates overly long titles to <= 80 chars without trailing dashes', () => {
  const longTitle = 'a'.repeat(79) + ' ' + 'b'.repeat(20);
  const result = slugify(longTitle);
  assert.ok(result.length <= 80, `Expected length <= 80, got ${result.length}`);
  assert.ok(!result.endsWith('-'), `Expected no trailing dash, got ${result}`);
  assert.equal(result, 'a'.repeat(79));
});

test('generateUniqueSlug returns base slug when available', async () => {
  const taken = new Set();
  const slug = await generateUniqueSlug(
    'Bahar Şenliği',
    async (candidate) => taken.has(candidate)
  );
  assert.equal(slug, 'bahar-senligi');
});

test('generateUniqueSlug appends -2 and -3 when slugs already exist', async () => {
  const taken = new Set(['bahar-senligi']);
  const second = await generateUniqueSlug(
    'Bahar Şenliği',
    async (candidate) => taken.has(candidate)
  );
  assert.equal(second, 'bahar-senligi-2');

  taken.add('bahar-senligi-2');
  const third = await generateUniqueSlug(
    'Bahar Şenliği',
    async (candidate) => taken.has(candidate)
  );
  assert.equal(third, 'bahar-senligi-3');
});

test('slugify uses a custom fallback for punctuation-only input', () => {
  assert.equal(slugify('!!!', 'club'), 'club');
});

test('generateUniqueSlug passes the fallback through and still adds suffixes', async () => {
  const taken = new Set(['album']);
  const slug = await generateUniqueSlug(
    '???',
    async (candidate) => taken.has(candidate),
    { fallback: 'album' }
  );
  assert.equal(slug, 'album-2');
});

test('cleanSlug trims and lower-cases URL slugs, and turns empty input into null', () => {
  assert.equal(cleanSlug('  Canik '), 'canik');
  assert.equal(cleanSlug('   '), null);
  assert.equal(cleanSlug(undefined), null);
  assert.equal(cleanSlug(['a', 'b']), null); // ?campus=a&campus=b arrives as an array
});
