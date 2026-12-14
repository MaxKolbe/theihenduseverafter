-- Well wishes guestbook (setup.md §9.6).

CREATE TABLE IF NOT EXISTS wishes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 500),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_wishes_created_at ON wishes (created_at DESC);

-- One row per accepted submission attempt. key_hash is an HMAC of the visitor's IP,
-- never the raw IP. Rows older than an hour are deleted by the API.
CREATE TABLE IF NOT EXISTS rate_limits (
  key_hash TEXT NOT NULL CHECK (length(key_hash) = 64),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_key_created ON rate_limits (key_hash, created_at);
