CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  key text PRIMARY KEY,
  count integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limit_buckets_expiry_idx ON rate_limit_buckets (expires_at);
ALTER TABLE rate_limit_buckets ENABLE ROW LEVEL SECURITY;
-- Server database role only; no public browser policies.
