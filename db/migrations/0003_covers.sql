DO $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('podoi-covers-0003'));
  ALTER TABLE posts ADD COLUMN IF NOT EXISTS cover text;
  ALTER TABLE post_drafts ADD COLUMN IF NOT EXISTS cover text;
END $$;
