import pool from './pool.js';

const campuses = [
  { name: 'Ballıca Kampüsü', slug: 'ballica' },
  { name: 'Canik Kampüsü', slug: 'canik' },
  { name: 'Kavak Kampüsü', slug: 'kavak' },
];

const categories = [
  { name: 'Teknoloji', slug: 'teknoloji' },
  { name: 'Kültür & Sanat', slug: 'kultur-sanat' },
  { name: 'Spor', slug: 'spor' },
  { name: 'Kariyer', slug: 'kariyer' },
  { name: 'Sosyal Sorumluluk', slug: 'sosyal-sorumluluk' },
];

const clubs = [
  {
    name: 'Yazılım ve Teknoloji Topluluğu',
    slug: 'yazilim-ve-teknoloji-toplulugu',
    description: 'Kodlama atölyeleri, hackathonlar ve teknik seminerler düzenleyen öğrenci topluluğu.',
    campusSlug: 'ballica',
    instagramUrl: 'https://instagram.com/samsun_yazilim_ornek',
    whatsappUrl: null,
  },
  {
    name: 'Fotoğrafçılık ve Sinema Topluluğu',
    slug: 'fotografcilik-ve-sinema-toplulugu',
    description: 'Kampüs gezileri, film gösterimleri ve fotoğraf sergileri düzenler.',
    campusSlug: 'canik',
    instagramUrl: 'https://instagram.com/samsun_fotograf_ornek',
    whatsappUrl: null,
  },
  {
    name: 'Doğa ve Spor Topluluğu',
    slug: 'doga-ve-spor-toplulugu',
    description: 'Hafta sonu doğa yürüyüşleri ve kampüs içi spor turnuvaları organize eder.',
    campusSlug: 'ballica',
    instagramUrl: 'https://instagram.com/samsun_dogaspor_ornek',
    whatsappUrl: null,
  },
  {
    name: 'Havacılık ve Uzay Topluluğu',
    slug: 'havacilik-ve-uzay-toplulugu',
    description: 'Model uçak atölyeleri, İHA geliştirme ekipleri ve teknik hangar gezileri düzenler.',
    campusSlug: 'ballica',
    instagramUrl: 'https://instagram.com/samsun_havacilik_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-havacilik-ornek',
  },
  {
    name: 'Girişimcilik ve Kariyer Topluluğu',
    slug: 'girisimcilik-ve-kariyer-toplulugu',
    description: 'Sektör söyleşileri, CV atölyeleri ve mezun buluşmaları ile öğrencileri iş dünyasına hazırlar.',
    campusSlug: 'canik',
    instagramUrl: 'https://instagram.com/samsun_kariyer_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-kariyer-ornek',
  },
  {
    name: 'Sürdürülebilirlik ve Gönüllülük Topluluğu',
    slug: 'surdurulebilirlik-ve-gonulluluk-toplulugu',
    description: 'Kampüste sıfır atık projeleri, fidan dikimi ve sosyal sorumluluk etkinlikleri yürütür.',
    campusSlug: 'kavak',
    instagramUrl: 'https://instagram.com/samsun_gonulluluk_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-gonulluluk-ornek',
  },
];

async function seed() {
  // 1. Insert campuses (ON CONFLICT makes re-running the script safe)
  for (const campus of campuses) {
    await pool.query(
      'INSERT INTO campuses (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING',
      [campus.name, campus.slug]
    );
  }

  // 2. Insert categories
  for (const category of categories) {
    await pool.query(
      'INSERT INTO categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING',
      [category.name, category.slug]
    );
  }

  // 3. Look up real campus IDs by slug instead of hardcoding 1, 2, 3
  const campusResult = await pool.query('SELECT id, slug FROM campuses');
  const campusIdBySlug = new Map(
    campusResult.rows.map((row) => [row.slug, row.id])
  );

  // 4. Insert sample clubs linked to their campus
  for (const club of clubs) {
    const campusId = campusIdBySlug.get(club.campusSlug);
    if (!campusId) {
      throw new Error(`Campus slug not found: ${club.campusSlug}`);
    }

    await pool.query(
      `INSERT INTO clubs (name, slug, description, campus_id, instagram_url, whatsapp_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [
        club.name,
        club.slug,
        club.description,
        campusId,
        club.instagramUrl,
        club.whatsappUrl,
      ]
    );
  }

  // 5. Print current row counts so we can confirm the seed worked
  const counts = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM campuses) AS campuses,
      (SELECT COUNT(*) FROM categories) AS categories,
      (SELECT COUNT(*) FROM clubs) AS clubs
  `);
  console.log('Seed complete. Row counts:', counts.rows[0]);
}

try {
  await seed();
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  // Close idle database connections so Node exits instead of hanging
  await pool.end();
}
