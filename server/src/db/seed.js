import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { QueryTypes } from 'sequelize';
import {
  sequelize,
  Campus,
  Category,
  Club,
  User,
  ClubRep,
  Post,
  Album,
  Photo,
  SavedEvent,
  Visit,
} from '../models/index.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';
import { ensureCheckConstraints } from './constraints.js';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Samsun2026!';

function daysFromNow(days, hour = 14, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour - 3, minute, 0, 0); // TRT (UTC+3) clock display
  return d;
}

function escapeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function createGallerySvg({ title, subtitle, campus, accent, secondary }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accent}" />
      <stop offset="100%" stop-color="${secondary}" />
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)" rx="24" />
  <circle cx="670" cy="110" r="140" fill="#ffffff" fill-opacity="0.08" />
  <circle cx="140" cy="490" r="180" fill="#ffffff" fill-opacity="0.07" />
  <rect x="56" y="56" width="688" height="488" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2" />
  <text x="88" y="135" fill="#ffd166" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">${escapeXml(campus.toUpperCase())}</text>
  <text x="88" y="255" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="40" font-weight="700">${escapeXml(title)}</text>
  <text x="88" y="315" fill="#e9ecef" font-family="Segoe UI, Arial, sans-serif" font-size="24">${escapeXml(subtitle)}</text>
  <text x="88" y="492" fill="#ced4da" font-family="Segoe UI, Arial, sans-serif" font-size="18">Samsun Üniversitesi — Kampüs Etkinlik Merkezi</text>
</svg>
`;
}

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
    description:
      'Kampüs gezileri, film gösterimleri ve fotoğraf sergileri düzenler.',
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

const seedUsers = [
  { name: 'Dr. Ahmet Yılmaz', email: 'admin@samsun.edu.tr', role: 'admin' },
  { name: 'Zeynep Kaya', email: 'zeynep.kaya@samsun.edu.tr', role: 'club_rep' },
  { name: 'Emre Demir', email: 'emre.demir@samsun.edu.tr', role: 'club_rep' },
  { name: 'Elif Çelik', email: 'elif.celik@samsun.edu.tr', role: 'club_rep' },
  { name: 'Mert Arslan', email: 'mert.arslan@samsun.edu.tr', role: 'club_rep' },
  {
    name: 'Selin Öztürk',
    email: 'selin.ozturk@samsun.edu.tr',
    role: 'club_rep',
  },
  { name: 'Burak Şahin', email: 'burak.sahin@samsun.edu.tr', role: 'student' },
  { name: 'Ayşe Aydın', email: 'ayse.aydin@samsun.edu.tr', role: 'student' },
  {
    name: 'Kerem Yıldız',
    email: 'kerem.yildiz@samsun.edu.tr',
    role: 'student',
  },
  { name: 'Derya Koç', email: 'derya.koc@samsun.edu.tr', role: 'student' },
  { name: 'Caner Aksoy', email: 'caner.aksoy@samsun.edu.tr', role: 'student' },
  { name: 'Melis Polat', email: 'melis.polat@samsun.edu.tr', role: 'student' },
];

const clubRepAssignments = [
  {
    email: 'zeynep.kaya@samsun.edu.tr',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
  },
  { email: 'emre.demir@samsun.edu.tr', clubSlug: 'havacilik-ve-uzay-toplulugu' },
  {
    email: 'elif.celik@samsun.edu.tr',
    clubSlug: 'fotografcilik-ve-sinema-toplulugu',
  },
  { email: 'mert.arslan@samsun.edu.tr', clubSlug: 'doga-ve-spor-toplulugu' },
  {
    email: 'mert.arslan@samsun.edu.tr',
    clubSlug: 'girisimcilik-ve-kariyer-toplulugu',
  },
  {
    email: 'selin.ozturk@samsun.edu.tr',
    clubSlug: 'surdurulebilirlik-ve-gonulluluk-toplulugu',
  },
];

const seedPosts = [
  {
    type: 'event',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    authorEmail: 'zeynep.kaya@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Ballıca Bahar Hackathonu ve Açık Kaynak Atölyesi',
    slug: 'ballica-bahar-hackathonu-2026',
    body: 'Takımını kur, 24 saat boyunca sürdürülebilir kampüs çözümleri geliştir. Başlangıçta Git/GitHub ve PostgreSQL mini eğitimi verilecektir.',
    startsAt: daysFromNow(4, 10, 0),
    venue: 'Ballıca Kampüsü Mühendislik Amfisi',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'havacilik-ve-uzay-toplulugu',
    authorEmail: 'emre.demir@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'İHA Hangar Turu ve Otonom Uçuş Semineri',
    slug: 'iha-hangar-turu-ve-otonom-ucus',
    body: 'Sabit kanat ve döner kanat İHA takımlarımızın atölye çalışmalarını yerinde inceleyin; telemetri ve uçuş kontrol sistemleri üzerine söyleşiye katılın.',
    startsAt: daysFromNow(7, 14, 30),
    venue: 'Ballıca Hangar Binası',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'girisimcilik-ve-kariyer-toplulugu',
    authorEmail: 'mert.arslan@samsun.edu.tr',
    categorySlug: 'kariyer',
    campusSlug: 'canik',
    title: 'Mezunlarla Kariyer Buluşması ve CV İnceleme Günü',
    slug: 'mezunlarla-kariyer-bulusmasi-2026',
    body: 'Savunma sanayii ve yazılım sektöründe çalışan Samsun Üniversitesi mezunları deneyimlerini paylaşıyor. Özgeçmişinizi getirerek birebir geri bildirim alabilirsiniz.',
    startsAt: daysFromNow(10, 13, 30),
    venue: 'Canik Kampüsü Konferans Salonu',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'fotografcilik-ve-sinema-toplulugu',
    authorEmail: 'elif.celik@samsun.edu.tr',
    categorySlug: 'kultur-sanat',
    campusSlug: 'canik',
    title: 'Açık Hava Belgesel Gösterimi ve Yönetmen Söyleşisi',
    slug: 'acik-hava-belgesel-gosterimi',
    body: 'Karadeniz kıyı kültürünü konu alan ödüllü kısa belgesel seçkisi gösterilecektir. Gösterim sonrası kamera ve kurgu ekibiyle soru-cevap yapılacaktır.',
    startsAt: daysFromNow(14, 18, 0),
    venue: 'Canik Kampüsü Kültür Merkezi Salonu',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'surdurulebilirlik-ve-gonulluluk-toplulugu',
    authorEmail: 'selin.ozturk@samsun.edu.tr',
    categorySlug: 'sosyal-sorumluluk',
    campusSlug: 'kavak',
    title: 'Kavak Kampüsü Fidan Dikimi ve Sıfır Atık Atölyesi',
    slug: 'kavak-fidan-dikimi-ve-sifir-atik',
    body: 'Kavak MYO çevresinde 150 fidan dikimi gerçekleştiriyoruz. Eldiven ve fidanlar topluluk tarafından sağlanacaktır; tüm öğrencilerimiz davetlidir.',
    startsAt: daysFromNow(17, 11, 0),
    venue: 'Kavak Kampüsü Yeşil Alan',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'announcement',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    authorEmail: 'zeynep.kaya@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Bahar Dönemi Yeni Üye ve Çalışma Grubu Başvuruları',
    slug: 'bahar-donemi-yeni-uye-basvurulari',
    body: 'Web geliştirme, yapay zekâ ve siber güvenlik çalışma gruplarımıza yeni dönem başvuruları açıldı. İlk tanışma toplantısı bu Cuma saat 15.00’te laboratuvarda yapılacaktır.',
    startsAt: null,
    venue: null,
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'announcement',
    clubSlug: 'fotografcilik-ve-sinema-toplulugu',
    authorEmail: 'elif.celik@samsun.edu.tr',
    categorySlug: 'kultur-sanat',
    campusSlug: null,
    title: 'Kampüsten Kareler Fotoğraf Yarışması Başvuru Rehberi',
    slug: 'kampusten-kareler-yarisma-rehberi',
    body: 'Üç kampüsümüzün tüm öğrencilerine açık fotoğraf yarışması için son gönderim tarihi ay sonudur. Her katılımcı en fazla 3 özgün kare gönderebilir.',
    startsAt: null,
    venue: null,
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'doga-ve-spor-toplulugu',
    authorEmail: 'mert.arslan@samsun.edu.tr',
    categorySlug: 'spor',
    campusSlug: 'ballica',
    title: 'Kızılırmak Deltası Doğa Yürüyüşü ve Kuş Gözlemi',
    slug: 'kizilirmak-deltasi-doga-yuruyusu',
    body: 'Sabah Ballıca Kampüsü ana kapısından servis hareket edecektir. Doğa yürüyüşü orta zorluktadır; su ve yürüyüş ayakkabısı önerilir.',
    startsAt: daysFromNow(21, 9, 0),
    venue: 'Ballıca Kampüsü Ana Giriş (Servis Kalkış)',
    openToNonMembers: true,
    status: 'pending',
    reviewedByAdmin: false,
  },
  {
    type: 'announcement',
    clubSlug: 'girisimcilik-ve-kariyer-toplulugu',
    authorEmail: 'mert.arslan@samsun.edu.tr',
    categorySlug: 'kariyer',
    campusSlug: 'canik',
    title: 'Teknopark Staj Programı Ön Başvuru Çağrısı',
    slug: 'teknopark-staj-programi-on-basvuru',
    body: 'Yaz dönemi gönüllü ve zorunlu staj olanakları için partner teknoloji firmalarıyla ön mülakat takvimi yakında paylaşılacaktır.',
    startsAt: null,
    venue: null,
    openToNonMembers: true,
    status: 'pending',
    reviewedByAdmin: false,
  },
  {
    type: 'event',
    clubSlug: 'doga-ve-spor-toplulugu',
    authorEmail: 'mert.arslan@samsun.edu.tr',
    categorySlug: 'spor',
    campusSlug: 'canik',
    title: 'Fakülteler Arası Masa Tenisi Turnuvası (Taslak)',
    slug: 'fakulteler-arasi-masa-tenisi-taslak',
    body: 'Turnuva fikstürü ve hakem listesi netleştiğinde onaya gönderilecektir.',
    startsAt: daysFromNow(25, 15, 0),
    venue: 'Canik Kapalı Spor Salonu',
    openToNonMembers: true,
    status: 'draft',
    reviewedByAdmin: false,
  },
  {
    type: 'event',
    clubSlug: 'havacilik-ve-uzay-toplulugu',
    authorEmail: 'emre.demir@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Gece Apron İnceleme Gezisi',
    slug: 'gece-apron-inceleme-gezisi',
    body: 'Öğrenci kulüplerine yönelik gece apron teknik gezisi planlanmaktadır.',
    startsAt: daysFromNow(12, 20, 30),
    venue: 'Ballıca Apron Kapısı',
    openToNonMembers: false,
    status: 'rejected',
    reviewedByAdmin: true,
    rejectionReason:
      'Gece saatlerindeki saha gezisi için hangar güvenliği ve gündüz saatine alma düzenlemesi gereklidir.',
  },
];

const seedAlbums = [
  {
    title: 'Ballıca Bahar Hackathonu Hazırlıkları',
    slug: 'ballica-bahar-hackathonu-hazirliklari',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    postSlug: 'ballica-bahar-hackathonu-2026',
    photos: [
      {
        filename: 'hackathon-atolye.svg',
        caption: 'Ballıca Mühendislik Amfisi takım kurulumu ve ekipman testi',
        svg: {
          title: 'Bahar Hackathonu 2026',
          subtitle: 'Ballıca Mühendislik Amfisi — Takım Masaları',
          campus: 'Ballıca Kampüsü',
          accent: '#0d6efd',
          secondary: '#1d3557',
        },
      },
      {
        filename: 'hackathon-sunum.svg',
        caption: 'Açık kaynak ve veritabanı mimarisi ön sunum provası',
        svg: {
          title: 'Açık Kaynak Atölyesi',
          subtitle: 'Git Akışı & PostgreSQL Tasarımı',
          campus: 'Ballıca Kampüsü',
          accent: '#198754',
          secondary: '#0f5132',
        },
      },
    ],
  },
  {
    title: 'Canik Kampüsü Fotoğraf Sergisi',
    slug: 'canik-kampusu-fotograf-sergisi',
    clubSlug: 'fotografcilik-ve-sinema-toplulugu',
    postSlug: 'acik-hava-belgesel-gosterimi',
    photos: [
      {
        filename: 'canik-sergi-salon.svg',
        caption: 'Canik Kültür Merkezi fuaye alanında sergilenen öğrenci kareleri',
        svg: {
          title: 'Kampüsten Kareler',
          subtitle: 'Canik Fotoğrafçılık ve Sinema Topluluğu',
          campus: 'Canik Kampüsü',
          accent: '#6f42c1',
          secondary: '#2b1b4d',
        },
      },
      {
        filename: 'canik-belgesel-gecesi.svg',
        caption: 'Kısa belgesel seçkisi ve yönetmen söyleşisi sahne hazırlığı',
        svg: {
          title: 'Belgesel Gösterimi',
          subtitle: 'Karadeniz Seçkisi ve Söyleşi',
          campus: 'Canik Kampüsü',
          accent: '#fd7e14',
          secondary: '#7a2e08',
        },
      },
    ],
  },
  {
    title: 'Ballıca İHA Atölyesi ve Test Uçuşu',
    slug: 'ballica-iha-atolyesi-ve-test-ucusu',
    clubSlug: 'havacilik-ve-uzay-toplulugu',
    postSlug: 'iha-hangar-turu-ve-otonom-ucus',
    photos: [
      {
        filename: 'ballica-iha-hangar.svg',
        caption: 'Sabit kanat İHA gövde montajı ve aviyonik kontrol listesi',
        svg: {
          title: 'İHA Hangar Atölyesi',
          subtitle: 'Sabit Kanat & Aviyonik Testi',
          campus: 'Ballıca Kampüsü',
          accent: '#dc3545',
          secondary: '#5c141c',
        },
      },
      {
        filename: 'ballica-telemetri-yer.svg',
        caption: 'Yer istasyonu telemetri bağlantısı ve otonom rota planlaması',
        svg: {
          title: 'Otonom Uçuş Testi',
          subtitle: 'Yer İstasyonu & Telemetri Analizi',
          campus: 'Ballıca Kampüsü',
          accent: '#0dcaf0',
          secondary: '#055160',
        },
      },
    ],
  },
];

const seedSavedPairs = [
  { email: 'burak.sahin@samsun.edu.tr', postSlug: 'ballica-bahar-hackathonu-2026' },
  { email: 'burak.sahin@samsun.edu.tr', postSlug: 'iha-hangar-turu-ve-otonom-ucus' },
  { email: 'ayse.aydin@samsun.edu.tr', postSlug: 'mezunlarla-kariyer-bulusmasi-2026' },
  { email: 'ayse.aydin@samsun.edu.tr', postSlug: 'acik-hava-belgesel-gosterimi' },
  { email: 'kerem.yildiz@samsun.edu.tr', postSlug: 'ballica-bahar-hackathonu-2026' },
  { email: 'derya.koc@samsun.edu.tr', postSlug: 'kavak-fidan-dikimi-ve-sifir-atik' },
];

const visitCountsNewestFirst = [28, 41, 35, 52, 47, 63, 39, 58, 74, 66];

async function seed() {
  // Ensure database connection & auto-create tables when run against a fresh DB
  await sequelize.authenticate();
  await sequelize.sync();
  await ensureCheckConstraints(sequelize);

  const campusBySlug = new Map();
  const categoryBySlug = new Map();
  const clubBySlug = new Map();
  const userByEmail = new Map();
  const postBySlug = new Map();

  // 1. Predefined campuses
  for (const campusData of campuses) {
    const [campus] = await Campus.findOrCreate({
      where: { slug: campusData.slug },
      defaults: { name: campusData.name, slug: campusData.slug },
    });
    campusBySlug.set(campus.slug, campus);
  }

  // 2. Categories
  for (const categoryData of categories) {
    const [category] = await Category.findOrCreate({
      where: { slug: categoryData.slug },
      defaults: { name: categoryData.name, slug: categoryData.slug },
    });
    categoryBySlug.set(category.slug, category);
  }

  // 3. Clubs
  for (const clubData of clubs) {
    const campus = campusBySlug.get(clubData.campusSlug);
    if (!campus) {
      throw new Error(`Campus slug not found: ${clubData.campusSlug}`);
    }

    const [club] = await Club.findOrCreate({
      where: { slug: clubData.slug },
      defaults: {
        name: clubData.name,
        slug: clubData.slug,
        description: clubData.description,
        campus_id: campus.id,
        instagram_url: clubData.instagramUrl,
        whatsapp_url: clubData.whatsappUrl,
      },
    });
    clubBySlug.set(club.slug, club);
  }

  // 4. Users (Admin, Club Reps, Students)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const userData of seedUsers) {
    const [user] = await User.findOrCreate({
      where: { email: userData.email },
      defaults: {
        name: userData.name,
        email: userData.email,
        password_hash: passwordHash,
        role: userData.role,
      },
    });
    userByEmail.set(user.email, user);
  }
  const adminUser = userByEmail.get('admin@samsun.edu.tr');

  // 5. Club Representative links
  for (const link of clubRepAssignments) {
    const user = userByEmail.get(link.email);
    const club = clubBySlug.get(link.clubSlug);
    if (user && club) {
      await ClubRep.findOrCreate({
        where: { user_id: user.id, club_id: club.id },
        defaults: { user_id: user.id, club_id: club.id },
      });
    }
  }

  // 6. Posts (events + announcements across published, pending, draft, rejected)
  for (const postData of seedPosts) {
    const club = clubBySlug.get(postData.clubSlug);
    const author = userByEmail.get(postData.authorEmail);
    const category = postData.categorySlug
      ? categoryBySlug.get(postData.categorySlug)
      : null;
    const campus = postData.campusSlug
      ? campusBySlug.get(postData.campusSlug)
      : null;

    const [post] = await Post.findOrCreate({
      where: { slug: postData.slug },
      defaults: {
        type: postData.type,
        club_id: club.id,
        author_id: author.id,
        category_id: category ? category.id : null,
        campus_id: campus ? campus.id : null,
        title: postData.title,
        slug: postData.slug,
        body: postData.body,
        starts_at: postData.startsAt,
        venue: postData.venue,
        open_to_non_members: postData.openToNonMembers,
        status: postData.status,
        reviewed_by: postData.reviewedByAdmin && adminUser ? adminUser.id : null,
        rejection_reason: postData.rejectionReason || null,
      },
    });
    postBySlug.set(post.slug, post);
  }

  // 7 & 8. Photo albums + local SVG images in server/uploads/seed/
  const seedUploadsDir = path.join(UPLOADS_DIR, 'seed');
  await fs.mkdir(seedUploadsDir, { recursive: true });

  for (const albumData of seedAlbums) {
    const club = clubBySlug.get(albumData.clubSlug);
    const linkedPost = albumData.postSlug
      ? postBySlug.get(albumData.postSlug)
      : null;

    const [album] = await Album.findOrCreate({
      where: { slug: albumData.slug },
      defaults: {
        club_id: club.id,
        post_id: linkedPost ? linkedPost.id : null,
        title: albumData.title,
        slug: albumData.slug,
      },
    });

    for (const photoData of albumData.photos) {
      const diskPath = path.join(seedUploadsDir, photoData.filename);
      await fs.writeFile(diskPath, createGallerySvg(photoData.svg), 'utf8');

      const publicPath = `/uploads/seed/${photoData.filename}`;
      await Photo.findOrCreate({
        where: { album_id: album.id, path: publicPath },
        defaults: {
          album_id: album.id,
          path: publicPath,
          caption: photoData.caption,
        },
      });
    }
  }

  // 9. Saved events for students
  for (const pair of seedSavedPairs) {
    const student = userByEmail.get(pair.email);
    const post = postBySlug.get(pair.postSlug);
    if (student && post) {
      await SavedEvent.findOrCreate({
        where: { user_id: student.id, post_id: post.id },
        defaults: { user_id: student.id, post_id: post.id },
      });
    }
  }

  // 10. Visit counts aligned with PostgreSQL CURRENT_DATE
  for (let offset = 0; offset < visitCountsNewestFirst.length; offset += 1) {
    const [{ day }] = await sequelize.query(
      'SELECT (CURRENT_DATE - $1::int)::text AS day',
      { bind: [offset], type: QueryTypes.SELECT }
    );
    await Visit.findOrCreate({
      where: { day },
      defaults: { day, count: visitCountsNewestFirst[offset] },
    });
  }

  // 11. Print all 10 table counts
  const counts = {
    campuses: await Campus.count(),
    categories: await Category.count(),
    clubs: await Club.count(),
    users: await User.count(),
    club_reps: await ClubRep.count(),
    posts: await Post.count(),
    albums: await Album.count(),
    photos: await Photo.count(),
    saved_events: await SavedEvent.count(),
    visits: await Visit.count(),
  };

  console.log('Seed complete. Row counts:', counts);
  console.log(
    `Demo login password for seeded accounts: ${DEMO_PASSWORD}\n` +
      '  Admin:    admin@samsun.edu.tr\n' +
      '  Club Rep: zeynep.kaya@samsun.edu.tr\n' +
      '  Student:  burak.sahin@samsun.edu.tr'
  );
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
