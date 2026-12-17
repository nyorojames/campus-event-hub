-- Campus Event Hub: PostgreSQL schema
-- Tables are ordered so parent tables are created before tables that reference them.

-- 1. Users (students, club representatives, and admins)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  -- Restrict role at the database level to the 3 roles in the permission matrix
  role TEXT NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'club_rep', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Campuses (e.g., Ballica, Canik)
CREATE TABLE campuses (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

-- 3. Categories for organizing events and announcements (e.g., Technology, Sports)
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

-- 4. Student clubs belonging to a campus
CREATE TABLE clubs (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  -- Prevent deleting a campus while clubs still belong to it
  campus_id INTEGER NOT NULL REFERENCES campuses(id) ON DELETE RESTRICT,
  instagram_url TEXT,
  whatsapp_url TEXT,
  -- Soft deactivation keeps past events and albums intact instead of deleting history
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Junction table linking club_rep users to the clubs they manage (many-to-many)
CREATE TABLE club_reps (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  -- Composite primary key ensures the same user cannot be assigned to the same club twice
  PRIMARY KEY (user_id, club_id)
);

-- 6. Posts: one table for both events and announcements, with approval workflow
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  -- Differentiates events (with date/venue) from announcements/news
  type TEXT NOT NULL CHECK (type IN ('event', 'announcement')),
  -- Keep posts protected if someone tries to hard-delete a club or author
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  -- Nullable so an announcement can exist without a category or specific campus
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  campus_id INTEGER REFERENCES campuses(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  body TEXT NOT NULL,
  -- Event-only fields (left NULL for announcements)
  starts_at TIMESTAMPTZ,
  venue TEXT,
  open_to_non_members BOOLEAN NOT NULL DEFAULT TRUE,
  -- Workflow: draft -> pending -> published or rejected
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending', 'published', 'rejected')),
  -- Admin who approved or rejected the post (NULL until reviewed)
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Photo albums owned by a club (optionally linked to a past event post)
CREATE TABLE albums (
  id SERIAL PRIMARY KEY,
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
  -- Optional link to an event post; if that post is deleted, keep the album
  post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Photos inside an album (files live on disk in server/uploads/; DB stores paths)
CREATE TABLE photos (
  id SERIAL PRIMARY KEY,
  -- Deleting an album automatically removes its photo records
  album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Student event bookmarks (each user can save a given post at most once)
CREATE TABLE saved_events (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Composite primary key prevents saving the same event twice
  PRIMARY KEY (user_id, post_id)
);

-- 10. Daily visit counts (one increment per IP every 2 hours, see visitor_ips)
CREATE TABLE visits (
  day DATE PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0)
);

-- 10b. When each visitor IP (stored as a SHA-256 hash) was last counted
CREATE TABLE IF NOT EXISTS visitor_ips (
  ip_hash TEXT PRIMARY KEY,
  last_counted_at TIMESTAMPTZ NOT NULL
);

-- 11. Indexes on frequent public feeds, club lookups, and moderation queues
CREATE INDEX IF NOT EXISTS idx_posts_public_events ON posts (type, status, starts_at);
CREATE INDEX IF NOT EXISTS idx_posts_club_status ON posts (club_id, status);
CREATE INDEX IF NOT EXISTS idx_posts_status_created ON posts (status, created_at);
CREATE INDEX IF NOT EXISTS idx_clubs_active_campus ON clubs (is_active, campus_id);
CREATE INDEX IF NOT EXISTS idx_albums_club ON albums (club_id);
CREATE INDEX IF NOT EXISTS idx_photos_album ON photos (album_id);
CREATE INDEX IF NOT EXISTS idx_club_reps_club ON club_reps (club_id);

-- Note: The `session` table is intentionally not defined here;
-- connect-pg-simple creates it on first start (createTableIfMissing in middleware/session.js).
