import { sequelize, Campus, Category, Club } from '../models/index.js';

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
    description:
      'Kodlama atölyeleri, hackathonlar ve teknik seminerler düzenleyen öğrenci topluluğu.',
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
    description:
      'Hafta sonu doğa yürüyüşleri ve kampüs içi spor turnuvaları organize eder.',
    campusSlug: 'ballica',
    instagramUrl: 'https://instagram.com/samsun_dogaspor_ornek',
    whatsappUrl: null,
  },
  {
    name: 'Havacılık ve Uzay Topluluğu',
    slug: 'havacilik-ve-uzay-toplulugu',
    description:
      'Model uçak atölyeleri, İHA geliştirme ekipleri ve teknik hangar gezileri düzenler.',
    campusSlug: 'ballica',
    instagramUrl: 'https://instagram.com/samsun_havacilik_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-havacilik-ornek',
  },
  {
    name: 'Girişimcilik ve Kariyer Topluluğu',
    slug: 'girisimcilik-ve-kariyer-toplulugu',
    description:
      'Sektör söyleşileri, CV atölyeleri ve mezun buluşmaları ile öğrencileri iş dünyasına hazırlar.',
    campusSlug: 'canik',
    instagramUrl: 'https://instagram.com/samsun_kariyer_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-kariyer-ornek',
  },
  {
    name: 'Sürdürülebilirlik ve Gönüllülük Topluluğu',
    slug: 'surdurulebilirlik-ve-gonulluluk-toplulugu',
    description:
      'Kampüste sıfır atık projeleri, fidan dikimi ve sosyal sorumluluk etkinlikleri yürütür.',
    campusSlug: 'kavak',
    instagramUrl: 'https://instagram.com/samsun_gonulluluk_ornek',
    whatsappUrl: 'https://chat.whatsapp.com/samsun-gonulluluk-ornek',
  },
];

async function seed() {
  // Ensure database connection & auto-create tables when run against a fresh DB
  await sequelize.authenticate();
  await sequelize.sync();

  const campusIdBySlug = new Map();

  // 1. Insert campuses idempotently
  for (const campusData of campuses) {
    const [campus] = await Campus.findOrCreate({
      where: { slug: campusData.slug },
      defaults: { name: campusData.name, slug: campusData.slug },
    });
    campusIdBySlug.set(campus.slug, campus.id);
  }

  // 2. Insert categories idempotently
  for (const categoryData of categories) {
    await Category.findOrCreate({
      where: { slug: categoryData.slug },
      defaults: { name: categoryData.name, slug: categoryData.slug },
    });
  }

  // 3. Insert sample clubs linked to their real campus ID
  for (const clubData of clubs) {
    const campusId = campusIdBySlug.get(clubData.campusSlug);
    if (!campusId) {
      throw new Error(`Campus slug not found: ${clubData.campusSlug}`);
    }

    await Club.findOrCreate({
      where: { slug: clubData.slug },
      defaults: {
        name: clubData.name,
        slug: clubData.slug,
        description: clubData.description,
        campus_id: campusId,
        instagram_url: clubData.instagramUrl,
        whatsapp_url: clubData.whatsappUrl,
      },
    });
  }

  // 4. Print current row counts so we can confirm the seed worked
  const [campusCount, categoryCount, clubCount] = await Promise.all([
    Campus.count(),
    Category.count(),
    Club.count(),
  ]);
  console.log('Seed complete. Row counts:', {
    campuses: campusCount,
    categories: categoryCount,
    clubs: clubCount,
  });
}

try {
  await seed();
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  // Close idle database connections so Node exits instead of hanging
  await sequelize.close();
}
