# Entity-Relationship Diagram — Campus Event Hub

Reference diagram matching `schema.sql` (11 tables; the `session` table is created by `connect-pg-simple` on Day 3).

```mermaid
erDiagram
    campuses {
        serial id PK
        text name UK
        text slug UK
    }

    categories {
        serial id PK
        text name UK
        text slug UK
    }

    users {
        serial id PK
        text name
        text email UK
        text password_hash
        text role
        timestamptz created_at
    }

    clubs {
        serial id PK
        text name UK
        text slug UK
        text description
        int campus_id FK
        text instagram_url
        text whatsapp_url
        text logo_path
        boolean is_active
        timestamptz created_at
    }

    club_reps {
        int user_id PK, FK
        int club_id PK, FK
    }

    posts {
        serial id PK
        text type
        int club_id FK
        int author_id FK
        int category_id FK
        int campus_id FK
        text title
        text slug UK
        text body
        timestamptz starts_at
        text venue
        boolean open_to_non_members
        text status
        int reviewed_by FK
        text rejection_reason
        timestamptz created_at
    }

    albums {
        serial id PK
        int club_id FK
        int post_id FK
        text title
        text slug UK
        timestamptz created_at
    }

    photos {
        serial id PK
        int album_id FK
        text path
        text caption
        timestamptz created_at
    }

    saved_events {
        int user_id PK, FK
        int post_id PK, FK
        timestamptz created_at
    }

    visits {
        date day PK
        int count
    }

    visitor_ips {
        text ip_hash PK
        timestamptz last_counted_at
    }

    campuses ||--o{ clubs : "hosts (RESTRICT)"
    campuses |o--o{ posts : "located_at (RESTRICT)"
    categories |o--o{ posts : "categorizes (SET NULL)"
    users ||--o{ club_reps : "represents (CASCADE)"
    clubs ||--o{ club_reps : "managed_by (CASCADE)"
    clubs ||--o{ posts : "publishes (RESTRICT)"
    users ||--o{ posts : "authors (RESTRICT)"
    users |o--o{ posts : "reviews (SET NULL)"
    clubs ||--o{ albums : "owns (RESTRICT)"
    posts |o--o{ albums : "documented_by (SET NULL)"
    albums ||--o{ photos : "contains (CASCADE)"
    users ||--o{ saved_events : "bookmarks (CASCADE)"
    posts ||--o{ saved_events : "saved_by (CASCADE)"
```

## Relationships & Delete Rules Summary

- **Many-to-many join tables (composite primary keys):**
  - `club_reps (user_id, club_id)`: connects `users` ↔ `clubs` so one club can have multiple reps and one user can represent multiple clubs.
  - `saved_events (user_id, post_id)`: connects `users` ↔ `posts` and prevents bookmarking the same event twice.
- **Two user links on `posts`:**
  - `author_id` (required, `ON DELETE RESTRICT`): who created the post.
  - `reviewed_by` (nullable, `ON DELETE SET NULL`): which admin approved or rejected it.
- **Standalone tables:**
  - `visits (day, count)`: daily visitor counter (no foreign keys).
  - `visitor_ips (ip_hash, last_counted_at)`: when each visitor IP (SHA-256 hash) was last counted, for the 2-hour rule (no foreign keys).
- **`ON DELETE` strategy:**
  - `RESTRICT`: blocks deleting parents that own history (`campuses`, `clubs`, `posts.author_id`). Clubs use `is_active = FALSE` for soft deactivation instead.
  - `CASCADE`: automatically removes pure child/link rows (`club_reps`, `saved_events`, `photos`).
  - `SET NULL`: preserves rows when an optional reference disappears (`posts.category_id`, `posts.reviewed_by`, `albums.post_id`).
