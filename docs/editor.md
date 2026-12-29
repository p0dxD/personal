# Private publishing

Choose **Private editor** in the site footer and sign in. The top menu offers **Publicaciones**, **Nueva entrada**, **Informes** and **Salir**. Informes appears when the integration is configured. Save your draft before leaving the editor.

Sign in at `/admin`. In **Nueva entrada**, choose the language and section. A build note starts with four suggested headings. Tutorials start blank. The address must be unique and stays fixed after creation. Use **Guardar borrador y revisar** to save the article privately. After reading the preview, check the approval box and choose **Publicar esta revisión**.

Use **Crear versión en inglés** or **Crear versión en español** to link a translation. Each language has a separate address, draft and approval. Editing a published entry leaves the last approved text public. A stale tab cannot publish a newer revision. Copy unsaved changes before reloading a stale form. **Retirar del sitio** removes just that language from public view and preserves its draft. Permanent deletion is available only when it is offline.

## Revision history

In **Publicaciones**, open **Historial** for the desired language. Pick a revision by UTC date and title. Check its cover, text, tags and excerpt, then expand the current text to compare. Confirm and choose **Restaurar como borrador**. The replaced revision stays in history. Public content and translations remain unchanged until separately approved. If another tab changed the post, review the current revision before trying again.

History starts with server changes after this update. Previously lost edits cannot be reconstructed. If both a public post and a separate draft already exist, the prior publication becomes the initial reference. Browser recovery copies remain separate. Permanently deleting a post also deletes its history for that language.

The editor runs `db/migrations/0004_history.sql` after the covers migration. If the application cannot create tables, run it as the schema owner. Include the table in backups.

## Database and upgrades

Use PostgreSQL 13 or later. Initialize a new database with `db/schema.sql`. Existing databases retain their addresses and are classified as English build notes. The first authorized editor request runs `db/migrations/0001_editor.sql` once under a transaction advisory lock. If the web role cannot alter the schema, run this file with the schema owner before deployment and grant the web role read and write privileges on `post_drafts`. The old site can continue reading the original posts table. Only use the new editor for changes once the rollout finishes. Keep both tables on rollback. The site needs its own database and existing admin session settings. No Rendimiento connection is required for editing.

## Local verification

Use a disposable database where the test account may create a schema, never a live database. Install Playwright and Chromium locally, set `TEST_DATABASE_URL` for that database and run:

```sh
npm ci
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node --test tests/editor.mjs
```

The test launches the standalone build on loopback port 35204 and creates then drops a random test schema. It checks an existing publication, offline tutorial editing, anonymous access, separate translations, approval of revisions and withdrawal.

## Rendimiento checks

The required test step runs `sh tests/ci.sh` in the Playwright image pinned in rendimiento.yaml. It uses Linux x64, temporary PostgreSQL over a local socket and simulated services. It includes the assistant and report suites when present on the branch.

The public article has one main heading. A matching first Markdown heading is omitted. Bullet lists under “What changed” appear as numbered changes. Reading time assumes 220 words per minute.

## Covers and reading

Under **Portada**, choose **Subir portada** to upload a landscape JPEG, PNG or WebP. A 3:2 aspect ratio works best. The browser resizes the image and the server converts it to WebP without metadata. Try a smaller image if processing fails. **Usar ilustración de la sección** restores the built-in laptop for build notes or notebook for tutorials. This requires neither Ollama nor an image service.

Save and review the draft before approving. A replacement remains private until its revision is published. A new translation starts with the original cover and can be edited independently. Covers are decorative. Include essential information in the text.

Add two or more level-two headings (`##`) for an automatic table of contents. On mobile, expand **In this article**. Put `> **Tip:** Review your draft.` on a separate line to highlight a tip. **Note** works too. Previous and next links include only published articles from the same section and language.

The first authenticated visit applies `db/migrations/0003_covers.sql` after the editor migration. If the application cannot alter tables, run it as the schema owner. Back up the database to preserve uploaded images.

## Formatting and preview

Under **Redacción**, select a phrase for **Negrita** (bold) or **Cursiva** (italic). Subheadings, lists, numbered steps, tips and code blocks apply to selected lines or the current line. Replace the selected example on a blank line. **Deshacer formato** undoes the last formatting action until the text changes.

**Enlace** and **Imagen** require an HTTPS address and a description. Use trusted public image URLs for inline images. Previewing loads them from that site. Use **Subir portada** to upload a cover from your device.

Use Ctrl or ⌘ with B, I or K for bold, italic or a link. **Ampliar vista previa** shows the full-width preview. Formatting remains visible as Markdown. Only **Guardar borrador y revisar** saves a draft.
