CREATE TABLE IF NOT EXISTS groups (
  group_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT,
  schedule_type VARCHAR(10) NOT NULL,
  CHECK (schedule_type IN ('fixed', 'schedule')),
  UNIQUE(name)
);

CREATE TABLE IF NOT EXISTS schedules (
  schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  group_id INTEGER NOT NULL REFERENCES groups(group_id) ON DELETE CASCADE,
  schedule_type VARCHAR(10) NOT NULL CHECK (schedule_type IN ('date', 'weekly', 'daily')),
  day VARCHAR(10),
  time_type VARCHAR(10) NOT NULL CHECK (time_type IN ('fixed', 'interval')),
  time_start INTEGER NOT NULL,
  duration INTEGER NOT NULL CHECK (time_start + duration <= 60 * 24),
  interval INTEGER,
  interval_end INTEGER,
  CONSTRAINT interval_end_values CHECK (
    CASE
      WHEN time_type = 'fixed' THEN (interval IS NULL AND interval_end IS NULL)
      ELSE (interval IS NOT NULL AND interval_end IS NOT NULL AND (interval_end <= 60 * 24))
    END
  ),
  CONSTRAINT day_values CHECK (
    CASE
      WHEN schedule_type = 'daily' THEN day IS NULL
      WHEN schedule_type = 'date' THEN day REGEXP '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'
      WHEN schedule_type = 'weekly' THEN day REGEXP '^[0-6]$'
      ELSE 0
    END
  )
);

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  username
  password
);

CREATE TABLE IF NOT EXISTS user_permissions (
  group_id INTEGER,
  user_id INTEGER
);