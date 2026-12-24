# Release reports

Set REPORTS_ORIGIN (for example https://example.com without a trailing slash or path), REPORTS_APPS (comma-separated application names) and REPORTS_READER_TOKEN (a dedicated revocable read key scoped to those apps) on the Podoi server. Store the key as a secret. Never reuse an agent key. Without configuration the option is hidden and the editor still works.

Open /admin/informes, choose an app and enter a version. Only on request does the server call informe_leer at /mcp. It creates a Spanish draft with request and update counts. Review it and publish from the editor if desired. Repeating the request for the same origin, app and version opens the existing post and preserves edits. Editing works while Rendimiento is offline.

The editor applies db/migrations/0002_reports.sql on initialization. If the database role cannot alter the table, run the file after the initial migration with an authorized role. To test after building, set TEST_DATABASE_URL to a disposable database and run node --test tests/reports.mjs with Playwright and Chromium available.
