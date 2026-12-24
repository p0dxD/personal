-- Apply after schema.sql. Two web replicas can start serving at the same time.
DO $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('podoi-editor-0001'));
  IF to_regclass('post_drafts') IS NULL THEN
    ALTER TABLE posts
      ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en' CHECK (language IN ('en','es')),
      ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'blog' CHECK (section IN ('blog','tutorial')),
      ADD COLUMN IF NOT EXISTS translation_group uuid NOT NULL DEFAULT gen_random_uuid(),
      ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;

    CREATE UNIQUE INDEX IF NOT EXISTS posts_translation_language
      ON posts (translation_group, language);

    -- Old releases SELECT * from posts. Never put unpublished revisions in a
    -- public row or return them from a public query, even during a rollout.
    CREATE TABLE post_drafts (
      post_id integer PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
      title text NOT NULL,
      excerpt text NOT NULL,
      content text NOT NULL,
      tags text[] NOT NULL,
      saved_at timestamptz NOT NULL DEFAULT now()
    );
  END IF;
END $$;
