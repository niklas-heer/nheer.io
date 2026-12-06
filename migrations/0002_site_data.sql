-- Site data moved from homelab Postgres and build-time API fetches into Cloudflare D1.
-- Every timestamp is stored as UTC ISO-8601 text (YYYY-MM-DDTHH:MM:SS.sssZ) and dates as YYYY-MM-DD.

CREATE TABLE IF NOT EXISTS listening_stats (
  date TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  time_listened INTEGER NOT NULL CHECK (time_listened >= 0),
  time_silence_removal INTEGER NOT NULL DEFAULT 0 CHECK (time_silence_removal >= 0),
  time_skipping INTEGER NOT NULL DEFAULT 0 CHECK (time_skipping >= 0),
  time_intro_skipping INTEGER NOT NULL DEFAULT 0 CHECK (time_intro_skipping >= 0),
  time_variable_speed INTEGER NOT NULL DEFAULT 0 CHECK (time_variable_speed >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS daily_stats (
  date TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  time_listened INTEGER NOT NULL DEFAULT 0 CHECK (time_listened >= 0),
  episodes_started INTEGER NOT NULL DEFAULT 0 CHECK (episodes_started >= 0),
  episodes_completed INTEGER NOT NULL DEFAULT 0 CHECK (episodes_completed >= 0),
  synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS podcasts (
  uuid TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  description TEXT,
  image_url TEXT,
  url TEXT,
  slug TEXT,
  category TEXT,
  folder TEXT,
  is_subscribed INTEGER NOT NULL DEFAULT 1 CHECK (is_subscribed IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS episodes (
  uuid TEXT PRIMARY KEY,
  podcast_uuid TEXT NOT NULL REFERENCES podcasts(uuid),
  title TEXT NOT NULL,
  slug TEXT,
  duration INTEGER NOT NULL DEFAULT 0,
  played_up_to INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now')),
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  starred INTEGER NOT NULL DEFAULT 0 CHECK (starred IN (0, 1)),
  completed_at TEXT,
  last_played_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS episode_history (
  episode_uuid TEXT NOT NULL REFERENCES episodes(uuid),
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  played_up_to INTEGER NOT NULL DEFAULT 0,
  delta_seconds INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (episode_uuid, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS inky_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  comment TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_title TEXT,
  source_url TEXT UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  used_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- JSON snapshots populated by scheduled Worker syncs ('hardcover', 'github_projects').
CREATE TABLE IF NOT EXISTS snapshots (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) WITHOUT ROWID;

-- Short-lived lease rows replace Postgres advisory locks in D1.
CREATE TABLE IF NOT EXISTS sync_leases (
  name TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires_at TEXT NOT NULL
) WITHOUT ROWID;

-- Audit log for scheduled and manual sync runs, surfaced by /build-health.json.
CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('ok', 'error', 'skipped')),
  summary TEXT,
  error TEXT
);

CREATE INDEX IF NOT EXISTS idx_episodes_podcast_uuid ON episodes(podcast_uuid);
CREATE INDEX IF NOT EXISTS idx_episodes_first_seen_at ON episodes(first_seen_at);
CREATE INDEX IF NOT EXISTS idx_episodes_completed ON episodes(completed, completed_at);
CREATE INDEX IF NOT EXISTS idx_episodes_in_progress ON episodes(completed, played_up_to, last_played_at);
CREATE INDEX IF NOT EXISTS idx_podcasts_category ON podcasts(category);
CREATE INDEX IF NOT EXISTS idx_inky_comments_active ON inky_comments(is_active, source_type, created_at);
CREATE INDEX IF NOT EXISTS idx_sync_runs_job_finished ON sync_runs(job, finished_at);
