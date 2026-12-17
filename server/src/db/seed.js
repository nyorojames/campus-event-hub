import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

// Real gallery photos committed with the project (server/uploads/ itself is git-ignored)
const SEED_IMAGES_DIR = fileURLToPath(new URL('./seed-images', import.meta.url));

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

// Dates are relative to the day the seed runs: negative = past event, positive = upcoming.
// Upcoming published events start 9+ days out, so they are still upcoming a week after seeding.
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
    startsAt: daysFromNow(-11, 10, 0),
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
    startsAt: daysFromNow(-8, 14, 30),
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
    startsAt: daysFromNow(-5, 13, 30),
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
    startsAt: daysFromNow(-1, 18, 0),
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
    startsAt: daysFromNow(2, 11, 0),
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
    startsAt: daysFromNow(13, 9, 0),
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
    startsAt: daysFromNow(16, 15, 0),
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
  // Past published events (shown under "Geçmiş Etkinlikler" on club pages)
  {
    type: 'event',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    authorEmail: 'zeynep.kaya@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Git ve GitHub’a Giriş Atölyesi',
    slug: 'git-ve-github-giris-atolyesi',
    body: 'Sürüm kontrolüne yeni başlayanlar için uygulamalı atölye: depo oluşturma, dal açma, pull request ve çakışma çözme adım adım çalışıldı.',
    startsAt: daysFromNow(-35, 14, 0),
    venue: 'Ballıca Kampüsü Bilgisayar Laboratuvarı 2',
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
    title: 'Analog Fotoğraf ve Karanlık Oda Atölyesi',
    slug: 'analog-fotograf-karanlik-oda-atolyesi',
    body: '35 mm film yükleme, pozlama ve karanlık odada baskı süreçleri uygulamalı olarak gösterildi. Katılımcılar kendi baskılarını alarak ayrıldı.',
    startsAt: daysFromNow(-27, 15, 0),
    venue: 'Canik Kampüsü Sanat Atölyesi',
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
    title: 'Sonbahar Kampüs Koşusu',
    slug: 'sonbahar-kampus-kosusu',
    body: 'Ballıca Kampüsü çevresinde 5 km’lik eğlence koşusu düzenlendi. Tüm katılımcılara madalya ve sıcak içecek ikram edildi.',
    startsAt: daysFromNow(-30, 9, 30),
    venue: 'Ballıca Kampüsü Spor Alanı',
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
    title: 'CV Hazırlama ve Mülakat Simülasyonu',
    slug: 'cv-hazirlama-ve-mulakat-simulasyonu',
    body: 'İnsan kaynakları uzmanlarıyla etkili özgeçmiş hazırlama ve birebir mülakat provası yapıldı.',
    startsAt: daysFromNow(-18, 14, 0),
    venue: 'Canik Kampüsü Seminer Salonu',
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
    title: 'Geri Dönüşüm Farkındalık Standı',
    slug: 'geri-donusum-farkindalik-standi',
    body: 'Kampüste atık ayrıştırma noktaları tanıtıldı; kâğıt, plastik ve elektronik atık toplama kampanyası başlatıldı.',
    startsAt: daysFromNow(-24, 12, 0),
    venue: 'Kavak Kampüsü Kantin Önü',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  // Upcoming published events (9+ days ahead)
  {
    type: 'event',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    authorEmail: 'zeynep.kaya@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Yapay Zekâ Destekli Web Geliştirme Atölyesi',
    slug: 'yapay-zeka-destekli-web-gelistirme-atolyesi',
    body: 'React ve Express ile küçük bir web uygulaması geliştirirken yapay zekâ araçlarını sorumlu şekilde kullanmayı öğreneceğiz. Dizüstü bilgisayarınızı getirmeyi unutmayın.',
    startsAt: daysFromNow(9, 13, 0),
    venue: 'Ballıca Kampüsü Mühendislik Amfisi',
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
    title: 'Kış Işığında Sokak Fotoğrafçılığı Yürüyüşü',
    slug: 'kis-isiginda-sokak-fotografciligi',
    body: 'Samsun sahil hattında kompozisyon ve doğal ışık üzerine uygulamalı bir yürüyüş. Telefon kamerası ile katılım da mümkündür.',
    startsAt: daysFromNow(12, 10, 30),
    venue: 'Canik Kampüsü Ana Giriş (Buluşma Noktası)',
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
    title: 'Model Uçak Tasarım ve Yapım Atölyesi',
    slug: 'model-ucak-tasarim-ve-yapim-atolyesi',
    body: 'Balsa ve köpük malzemeyle uçabilen bir model uçak tasarlayıp üretiyoruz. Malzemeler topluluk tarafından sağlanacaktır.',
    startsAt: daysFromNow(16, 14, 0),
    venue: 'Ballıca Hangar Binası Atölye',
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
    title: 'Kampüsler Arası Kış Futsal Turnuvası',
    slug: 'kampusler-arasi-kis-futsal-turnuvasi',
    body: 'Her kampüsten takımların katılacağı tek günlük futsal turnuvası. Takım kayıtları turnuvadan iki gün öncesine kadar açıktır.',
    startsAt: daysFromNow(20, 17, 0),
    venue: 'Ballıca Kapalı Spor Salonu',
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
    title: 'Fikirden Şirkete: Teknopark Girişimcilik Söyleşisi',
    slug: 'fikirden-sirkete-girisimcilik-soylesisi',
    body: 'Samsun Teknopark’ta şirket kuran genç girişimciler yatırım, ekip kurma ve ilk müşteri deneyimlerini anlatıyor.',
    startsAt: daysFromNow(22, 15, 0),
    venue: 'Canik Kampüsü Konferans Salonu',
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
    title: 'Atakum Sahil Temizliği ve Atık Ayrıştırma Günü',
    slug: 'atakum-sahil-temizligi',
    body: 'Atakum sahilinde gönüllü temizlik ve toplanan atıkların ayrıştırılması. Eldiven ve çuvallar topluluk tarafından sağlanacaktır.',
    startsAt: daysFromNow(27, 10, 0),
    venue: 'Atakum Sahili (Kavak Kampüsü’nden servis)',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
  {
    type: 'event',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    authorEmail: 'zeynep.kaya@samsun.edu.tr',
    categorySlug: 'teknoloji',
    campusSlug: 'ballica',
    title: 'Yarıyıl Kodlama Kampı',
    slug: 'yariyil-kodlama-kampi',
    body: 'Yarıyıl tatilinde üç gün sürecek kampta takım halinde bir mobil uygulama geliştireceğiz. Kontenjan 40 kişiyle sınırlıdır.',
    startsAt: daysFromNow(35, 10, 0),
    venue: 'Ballıca Kampüsü Bilgisayar Laboratuvarı 1',
    openToNonMembers: true,
    status: 'published',
    reviewedByAdmin: true,
  },
];

// Gallery albums. A photo with `svg` is a drawn placeholder generated below; any other
// photo is a real image copied from server/src/db/seed-images/ (sources in CREDITS.md there).
// Albums with an empty `photos` list are left for club reps to fill from the rep panel.
const seedAlbums = [
  {
    title: 'Ballıca Bahar Hackathonu Hazırlıkları',
    slug: 'ballica-bahar-hackathonu-hazirliklari',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    postSlug: 'ballica-bahar-hackathonu-2026',
    photos: [
      {
        filename: 'hackathon-atolye.jpg',
        caption: 'Takımlar kod yazarken birlikte hata ayıklıyor. Fotoğraf: Silva.1994 / Wikimedia Commons, CC BY-SA 4.0',
      },
      {
        filename: 'hackathon-sunum.jpg',
        caption: 'Açılış brifingi ve takım planlaması. Fotoğraf: Startup Goa / Wikimedia Commons, CC BY-SA 4.0',
      },
    ],
  },
  {
    title: 'İNOVEST 2027 Teknoloji ve Proje Buluşması',
    slug: 'inovest-2027-teknoloji-ve-proje-bulusmasi',
    clubSlug: 'yazilim-ve-teknoloji-toplulugu',
    postSlug: null,
    photos: [
      {
        filename: 'inovest-2027-katilimcilar.jpg',
        caption: 'İNOVEST 2027 söyleşisine katılan öğrenciler. Fotoğraf: Samsun Üniversitesi',
      },
      {
        filename: 'inovest-2027-toplu-fotograf.jpg',
        caption: 'İNOVEST 2027 katılımcılarıyla toplu fotoğraf. Fotoğraf: Samsun Üniversitesi',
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
        filename: 'canik-sergi-salon.jpg',
        caption: 'Sergi salonunda öğrenci kareleri. Fotoğraf: Jacques Bihin / Wikimedia Commons, CC BY-SA 4.0',
      },
      {
        filename: 'canik-yerleskesi.jpg',
        caption: 'Samsun Üniversitesi Canik Yerleşkesi. Fotoğraf: 𐰇𐱅𐰚𐰤 / Wikimedia Commons, CC BY-SA 4.0',
      },
      {
        // Placeholder kept on purpose: replace it with your own photo from the rep panel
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
        filename: 'ballica-iha-hangar.jpg',
        caption: 'Sabit kanatlı bir İHA (TEI Toygar, TEKNOFEST 2021). Fotoğraf: CeeGee / Wikimedia Commons, CC BY-SA 4.0',
      },
      {
        filename: 'ballica-telemetri-yer.jpg',
        caption: 'Taşınabilir İHA yer kontrol istasyonu. Fotoğraf: Samworthington / Wikimedia Commons, CC BY-SA 4.0',
      },
    ],
  },
  {
    title: 'AviFest’26 ve TEKNOFEST Kareleri',
    slug: 'avifest-26-ve-teknofest-kareleri',
    clubSlug: 'havacilik-ve-uzay-toplulugu',
    postSlug: null,
    photos: [
      {
        filename: 'avifest-26-sahne.jpg',
        caption: 'AviFest’26: havacılık sektöründen konuklarla panel. Fotoğraf: Samsun Üniversitesi',
      },
      {
        filename: 'avifest-26-salon.jpg',
        caption: 'AviFest’26 söyleşisini dolduran öğrenciler. Fotoğraf: Samsun Üniversitesi',
      },
      {
        filename: 'teknofest-2022-pavyon.jpg',
        caption: 'TEKNOFEST 2022’de Samsun Üniversitesi pavyonu. Fotoğraf: 𐰇𐱅𐰚𐰤 / Wikimedia Commons, CC BY-SA 4.0',
      },
    ],
  },
  // Empty albums linked to past events: photos to be uploaded by the club reps
  {
    title: 'Sonbahar Kampüs Koşusu',
    slug: 'sonbahar-kampus-kosusu-fotograflari',
    clubSlug: 'doga-ve-spor-toplulugu',
    postSlug: 'sonbahar-kampus-kosusu',
    photos: [],
  },
  {
    title: 'CV ve Mülakat Atölyesi',
    slug: 'cv-ve-mulakat-atolyesi-fotograflari',
    clubSlug: 'girisimcilik-ve-kariyer-toplulugu',
    postSlug: 'cv-hazirlama-ve-mulakat-simulasyonu',
    photos: [],
  },
  {
    title: 'Kavak Fidan Dikimi',
    slug: 'kavak-fidan-dikimi-fotograflari',
    clubSlug: 'surdurulebilirlik-ve-gonulluluk-toplulugu',
    postSlug: 'kavak-fidan-dikimi-ve-sifir-atik',
    photos: [],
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
  for (const userData of seedUsers) {
    const [user] = await User.findOrCreate({
      where: { email: userData.email },
      defaults: {
        name: userData.name,
        email: userData.email,
        password: DEMO_PASSWORD, // hashed by the User model's beforeValidate hook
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

  // 7 & 8. Photo albums + their images in server/uploads/seed/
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
      if (photoData.svg) {
        // Drawn placeholder: generate the SVG file
        await fs.writeFile(diskPath, createGallerySvg(photoData.svg), 'utf8');
      } else {
        // Real photo: copy it from server/src/db/seed-images/
        await fs.copyFile(path.join(SEED_IMAGES_DIR, photoData.filename), diskPath);
      }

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
