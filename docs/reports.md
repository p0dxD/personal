# Release reports

Set REPORTS_ORIGIN (for example https://example.com without a trailing slash or path), REPORTS_APPS (comma-separated application names) and REPORTS_READER_TOKEN (a dedicated revocable read key scoped to those apps) on the Podoi server. Store the key as a secret. Never reuse an agent key. Without configuration the option is hidden and the editor still works.

Open /admin/informes, choose an app and enter a version. Only on request does the server call informe_leer at /mcp. It creates a Spanish draft with request and update counts. Review it and publish from the editor if desired. Repeating the request for the same origin, app and version opens the existing post and preserves edits. Editing works while Rendimiento is offline.

The editor applies db/migrations/0002_reports.sql on initialization. If the database role cannot alter the table, run the file after the initial migration with an authorized role. To test after building, set TEST_DATABASE_URL to a disposable database and run node --test tests/reports.mjs with Playwright and Chromium available.

## Recent changes

In an imported draft, expand the app and version under **Cambios** and choose **Consultar cambios recientes**. The server calls `app_estado` with the same key. It filters the last week's list (up to 30 entries per app) by release and shipped status. Only distinct titles from requests, Ruta entries and dependency updates reach the editor. Coverage can be partial. Titles describe requests and may contain private information. Verify outcomes and remove sensitive details before using them.

Select, edit and classify the titles. **Añadir al borrador** inserts them under “Qué cambió” without saving. To request a proposal, copy the updated draft into the assistant, review the material and authorize the submission. If offline or no titles are available, continue editing manually. The counts report works independently.

## Monthly summary

Update Rendimiento with monthly queries first. In Informes choose the app and UTC month and select **Abrir resumen mensual**. This creates a private Spanish draft with totals and counts by verified release. Check the figures before publishing. The notebook covers up to 60 days of runs and the last 100 releases, so coverage may be partial. Historical titles are excluded.

Reopening the same month keeps the original snapshot and your edits without refreshing totals. If the source is offline, open the saved draft from Publicaciones.
