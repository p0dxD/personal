import { readFile } from "node:fs/promises";
import path from "node:path";
import { query } from "@/lib/db";

export type Post = {
  cover?: string | null;
  id: number;
  language: "es" | "en";
  section: "blog" | "tutorial";
  translation_group: string;
  revision: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type PostInput = {
  cover: string | null;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
};

// Public read paths are hit on every homepage/blog request by anonymous
// visitors, so a DB outage (e.g. Postgres not deployed/reachable yet) must
// degrade to an empty list rather than crashing the whole page — the rest
// of the homepage (Hero, Projects, About, Contact) has nothing to do with
// the blog and shouldn't go down with it. Admin-facing functions below are
// intentionally left to throw, since a logged-in admin should see DB errors
// directly rather than have them hidden.
export async function getPublishedPosts(limit?: number): Promise<Post[]> {
  try {
    await releaseDue();
    // Keep image payloads out of lists, including on installations predating the editor.
    const columns = await query<{attname:string}>("SELECT attname FROM pg_attribute WHERE attrelid='posts'::regclass AND attname IN ('language','section','translation_group','revision') AND NOT attisdropped");
    const list = "SELECT id, slug, title, excerpt, content, tags, published, created_at, updated_at" +
      columns.rows.map(({attname}) => ", " + attname).join("") + " FROM posts WHERE published = true ORDER BY created_at DESC, id DESC";
    const result = limit
      ? await query<Post>(
          list + " LIMIT $1",
          [limit]
        )
      : await query<Post>(
          list
        );
    return result.rows;
  } catch (error) {
    console.error("getPublishedPosts failed:", error);
    return [];
  }
}

export async function getPublishedPostBySlug(slug: string): Promise<Post | null> {
  try {
    await releaseDue();
    const result = await query<Post>(
      "SELECT * FROM posts WHERE slug = $1 AND published = true",
      [slug]
    );
    return result.rows[0] ?? null;
  } catch (error) {
    console.error("getPublishedPostBySlug failed:", error);
    return null;
  }
}

export type EditorialPost = Post & { publish_at: Date | null; has_draft: boolean };

// Run only from authenticated admin routes. Keep public reads independent of
// DDL permissions. Operators can pre-apply the same migration if required.
let migration: Promise<void> | undefined;
export async function prepareEditor() {
  migration ??= (async () => {
    const { rows } = await query("SELECT to_regclass('post_drafts') AS ready");
    if (!rows[0].ready) {
      const sql = await readFile(path.join(process.cwd(), "db/migrations/0001_editor.sql"), "utf8");
      await query(sql);
    }
    const cover = await query("SELECT 1 FROM pg_attribute WHERE attrelid='post_drafts'::regclass AND attname='cover' AND NOT attisdropped");
    if (!cover.rowCount) await query(await readFile(path.join(process.cwd(), "db/migrations/0003_covers.sql"), "utf8"));
    const schedule = await query("SELECT 1 FROM pg_attribute WHERE attrelid='posts'::regclass AND attname='publish_at' AND NOT attisdropped");
    if (!schedule.rowCount) await query(await readFile(path.join(process.cwd(),"db/migrations/0005_schedule.sql"),"utf8"));
    const history = await query("SELECT to_regclass('post_history') AS ready");
    if (!history.rows[0].ready) await query(await readFile(path.join(process.cwd(), "db/migrations/0004_history.sql"), "utf8"));
  })().catch((error) => {
    migration = undefined;
    throw error;
  });
  await migration;
}

const editorialQuery = `
  SELECT p.id, p.slug, p.language, p.section, p.translation_group, p.revision,
         p.published, CASE WHEN p.scheduled_revision=p.revision THEN p.publish_at END AS publish_at, p.created_at, d.post_id IS NOT NULL AS has_draft,
         COALESCE(d.saved_at, p.updated_at) AS updated_at,
         CASE WHEN d.post_id IS NULL THEN p.cover ELSE d.cover END AS cover,
         COALESCE(d.title, p.title) AS title,
         COALESCE(d.excerpt, p.excerpt) AS excerpt,
         COALESCE(d.content, p.content) AS content,
         COALESCE(d.tags, p.tags) AS tags
    FROM posts p LEFT JOIN post_drafts d ON d.post_id = p.id`;

export async function getAllPostsForAdmin() {
  await prepareEditor();
  await releaseDue();
  return (await query<EditorialPost>(editorialQuery + " ORDER BY updated_at DESC")).rows;
}

export async function getPostByIdForAdmin(id: number) {
  await prepareEditor();
  await releaseDue();
  return (await query<EditorialPost>(editorialQuery + " WHERE p.id = $1", [id])).rows[0] ?? null;
}

export async function linkedTranslationId(post: Post) {
  const result = await query<{id: number}>(
    "SELECT id FROM posts WHERE translation_group = $1 AND language <> $2 LIMIT 1",
    [post.translation_group, post.language],
  );
  return result.rows[0]?.id;
}

export async function createPost(data: PostInput & Pick<Post, "language" | "section">, sourceId?: number) {
  await prepareEditor();
  const result = await query<Post>(
    `INSERT INTO posts (slug, title, excerpt, content, tags, language, section, translation_group, cover)
     SELECT $1, $2, $3, $4, $5,
       CASE WHEN src.language = 'en' THEN 'es' WHEN src.language = 'es' THEN 'en' ELSE $6 END,
       COALESCE(src.section, $7), COALESCE(src.translation_group, gen_random_uuid()), $9
     FROM (SELECT $8::integer AS source) arg LEFT JOIN posts src ON src.id = arg.source
     WHERE arg.source IS NULL OR src.id IS NOT NULL
     RETURNING *`,
    [data.slug, data.title, data.excerpt, data.content, data.tags, data.language, data.section, sourceId ?? null, data.cover]
  );
  return result.rows[0] ?? null;
}

// The update and this CTE share a PostgreSQL snapshot. A stale revision
// returns no id, so it cannot add history or overwrite another draft.
function archive(changed: "edited" | "approved" | "withdrawn") {
  return `archived AS (
    INSERT INTO post_history (post_id, revision, title, excerpt, content, tags, cover, was_public, saved_at)
    SELECT old.id, old.revision, old.title, old.excerpt, old.content, old.tags, old.cover,
           old.published AND NOT old.has_draft, old.updated_at
    FROM (${editorialQuery}) old JOIN ${changed} changed ON changed.id = old.id
  )`;
}

export type PastRevision = Pick<Post, "title" | "excerpt" | "content" | "tags" | "revision" | "cover"> &
  { was_public: boolean; saved_at: string };

export async function historyList(id: number) {
  await prepareEditor();
  return (await query<Pick<PastRevision,"revision"|"saved_at"|"title"|"was_public">>(
    "SELECT revision,saved_at,title,was_public FROM post_history WHERE post_id=$1 ORDER BY revision DESC",[id])).rows;
}

export async function pastRevision(id: number, revision: number) {
  await prepareEditor();
  return (await query<PastRevision>("SELECT * FROM post_history WHERE post_id=$1 AND revision=$2",[id,revision])).rows[0];
}

// Lock the revision in the same statement as the draft write. Saving a draft
// leaves the last approved snapshot and its permanent address intact.
export async function updatePost(id: number, revision: number, data: PostInput) {
  await prepareEditor();
  const result = await query(
    `WITH edited AS (
       UPDATE posts SET publish_at = NULL, revision = revision + 1
       WHERE id = $1 AND revision = $2 RETURNING id
     ), ${archive("edited")}
     INSERT INTO post_drafts (post_id, title, excerpt, content, tags, cover)
       SELECT id, $3, $4, $5, $6, $7 FROM edited
     ON CONFLICT (post_id) DO UPDATE SET title = EXCLUDED.title, excerpt = EXCLUDED.excerpt,
       content = EXCLUDED.content, tags = EXCLUDED.tags, cover = EXCLUDED.cover, saved_at = now()`,
    [id, revision, data.title, data.excerpt, data.content, data.tags, data.cover]
  );
  return result.rowCount === 1;
}

export async function deletePost(id: number, revision: number) {
  await prepareEditor();
  return (await query("DELETE FROM posts WHERE id = $1 AND revision = $2 AND NOT published",
    [id, revision])).rowCount === 1;
}

export async function setPublished(id: number, revision: number, publish: boolean) {
  await prepareEditor();
  if (!publish) {
    return (await query(
      `WITH withdrawn AS (
        UPDATE posts SET publish_at = NULL, published = false, revision = revision + 1 WHERE id = $1 AND revision = $2 AND published RETURNING id
      ), ${archive("withdrawn")} SELECT id FROM withdrawn`,
      [id, revision])).rowCount === 1;
  }
  const result = await query(
    `WITH approved AS (
       UPDATE posts p SET title = d.title, excerpt = d.excerpt, content = d.content,
         tags = d.tags, cover = d.cover, publish_at = NULL, published = true, revision = p.revision + 1, updated_at = now()
       FROM (${editorialQuery}) d
       WHERE p.id = $1 AND p.revision = $2 AND p.id = d.id
         AND (NOT p.published OR d.has_draft)
         AND trim(d.title) <> '' AND trim(d.content) <> ''
       RETURNING p.id
     ), ${archive("approved")}, cleared AS (
       DELETE FROM post_drafts WHERE post_id IN (SELECT id FROM approved)
     ) SELECT id FROM approved`, [id, revision]
  );
  return result.rowCount === 1;
}


// A visit after the deadline promotes only the approved revision. Changes,
// cancellation and publication all contend on the same revision number.
async function releaseDue() {
  try {
    const due = await query<{id:number;revision:number}>("SELECT id,revision FROM posts WHERE publish_at <= now() AND revision=scheduled_revision");
    for (const row of due.rows) await setPublished(row.id,row.revision,true);
  } catch (error) {
    if ((error as {code?:string}).code !== "42703") console.error("Scheduled publication unavailable");
  }
}

export async function schedule(id:number, revision:number, at:Date|null) {
  await prepareEditor();
  return (await query(`UPDATE posts p SET publish_at=$3::timestamptz, scheduled_revision=p.revision+1, revision=p.revision+1
    FROM (${editorialQuery}) d WHERE p.id=$1 AND d.id=p.id AND p.revision=$2
    AND (($3::timestamptz IS NULL AND p.publish_at IS NOT NULL) OR
      ($3::timestamptz > now() AND (NOT p.published OR d.has_draft)
      AND trim(d.title)<>'' AND trim(d.content)<>''))`,[id,revision,at])).rowCount===1;
}
