PRAGMA foreign_keys = ON;

CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  iterations INTEGER NOT NULL DEFAULT 310000,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE TABLE admin_sessions (
  id TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip TEXT,
  user_agent TEXT,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_login_attempts_key ON login_attempts(attempt_key, created_at);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL,
  short_description TEXT,
  featured_image TEXT,
  image_file_id TEXT,
  organization_name TEXT,
  notification_number TEXT,
  important_dates TEXT,
  application_start_date TEXT,
  last_date TEXT,
  fee_details TEXT,
  age_limit TEXT,
  total_vacancies TEXT,
  qualification TEXT,
  selection_process TEXT,
  salary_details TEXT,
  full_content TEXT,
  seo_title TEXT,
  seo_description TEXT,
  seo_keywords TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'scheduled')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_breaking INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE INDEX idx_posts_status_published ON posts(status, published_at DESC);
CREATE INDEX idx_posts_category_status ON posts(category_id, status, published_at DESC);
CREATE INDEX idx_posts_org ON posts(organization_name);
CREATE INDEX idx_posts_title ON posts(title);

CREATE TABLE important_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  link_type TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  open_new_tab INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
CREATE INDEX idx_important_links_post ON important_links(post_id, display_order);

CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  name TEXT,
  mime_type TEXT,
  size INTEGER,
  width INTEGER,
  height INTEGER,
  uploaded_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (uploaded_by) REFERENCES admins(id)
);

CREATE TABLE website_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE navigation_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  parent_id INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (parent_id) REFERENCES navigation_items(id) ON DELETE SET NULL
);

CREATE TABLE homepage_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category_id INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  limit_count INTEGER NOT NULL DEFAULT 6,
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE scheduled_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  publish_at TEXT NOT NULL,
  processed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
CREATE INDEX idx_scheduled_posts_pending ON scheduled_posts(processed, publish_at);

-- seed defaults
INSERT INTO categories (name, slug, sort_order, is_active) VALUES
  ('Latest Jobs', 'latest-jobs', 10, 1),
  ('Results', 'results', 20, 1),
  ('Admit Card', 'admit-card', 30, 1),
  ('Answer Key', 'answer-key', 40, 1),
  ('Admission', 'admission', 50, 1),
  ('Scholarship', 'scholarship', 60, 1),
  ('Syllabus', 'syllabus', 70, 1),
  ('University Updates', 'university-updates', 80, 1),
  ('Government Schemes', 'government-schemes', 90, 1);

INSERT INTO website_settings (key, value) VALUES
  ('site_name', 'Online Update STM'),
  ('site_tagline', 'Sarkari Result, Government Jobs & Education Updates'),
  ('site_description', 'Latest Sarkari Result, Government Jobs, Admit Card, Answer Key, Admission, Scholarship, Syllabus & University Updates.'),
  ('site_logo', ''),
  ('contact_email', 'onlineupdatestm@gmail.com'),
  ('facebook_url', ''),
  ('twitter_url', ''),
  ('instagram_url', ''),
  ('youtube_url', ''),
  ('telegram_url', ''),
  ('whatsapp_url', ''),
  ('footer_text', 'Online Update STM – Government Jobs, Sarkari Result & Education Updates.');


curl -X POST https://.workers.dev/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{"token":"7e4c9a2f-1b6d-4f8e-a3c5-9d2b7e1f6a9c","email":"abc@gmail.com","password":"123"}'
