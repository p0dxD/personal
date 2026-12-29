DO $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('podoi-history-0004'));
  IF to_regclass('post_history') IS NULL THEN
    CREATE TABLE post_history (
      post_id integer NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      revision integer NOT NULL,
      title text NOT NULL,
      excerpt text NOT NULL,
      content text NOT NULL,
      tags text[] NOT NULL,
      cover text,
      was_public boolean NOT NULL,
      saved_at timestamptz NOT NULL,
      PRIMARY KEY (post_id, revision)
    );
    -- Existing drafts can obscure the last public snapshot. Its exact
    -- revision is unknown, so reserve zero for this migration baseline.
    INSERT INTO post_history
      SELECT p.id,0,p.title,p.excerpt,p.content,p.tags,p.cover,true,p.updated_at
      FROM posts p JOIN post_drafts d ON d.post_id=p.id WHERE p.published;
  END IF;
END $$;
