-- Only the optional import feature needs this addition.
DO $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('podoi-reports-0002'));
  ALTER TABLE posts ADD COLUMN IF NOT EXISTS report_key text;
  CREATE UNIQUE INDEX IF NOT EXISTS posts_report_key ON posts(report_key);
END $$;
