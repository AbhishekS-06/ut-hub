CREATE TABLE items (
  id TEXT PRIMARY KEY,
  course TEXT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  due TEXT NOT NULL,
  previous_due TEXT,
  due_changed_at TEXT,
  time_confirmed INTEGER NOT NULL,
  url TEXT,
  done INTEGER NOT NULL DEFAULT 0,
  first_seen TEXT NOT NULL,
  last_seen TEXT NOT NULL
);

CREATE TABLE sync_state (
  source TEXT PRIMARY KEY,
  last_attempt TEXT NOT NULL,
  last_success TEXT,
  error TEXT
);
