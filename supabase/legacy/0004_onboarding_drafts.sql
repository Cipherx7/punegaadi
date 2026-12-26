CREATE TABLE IF NOT EXISTS dealer_onboarding_drafts (
  user_id text PRIMARY KEY,
  draft jsonb NOT NULL
);
ALTER TABLE dealer_onboarding_drafts ENABLE ROW LEVEL SECURITY;
