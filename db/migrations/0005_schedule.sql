ALTER TABLE posts ADD COLUMN IF NOT EXISTS publish_at timestamptz, ADD COLUMN IF NOT EXISTS scheduled_revision integer;
CREATE INDEX IF NOT EXISTS posts_pending_date ON posts(publish_at) WHERE publish_at IS NOT NULL;
