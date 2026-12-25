# Optional writing assistance

Choose the draft language in the private editor. Open **Asistencia opcional de escritura**, then copy the current body or paste a report, conversation or excerpt. When creating a linked translation, **Copiar original** also copies the original body. Choose **Redactar** to draft or **Traducir** to translate.

Remove sensitive material before sending. Check the consent box and request a proposal to authorize a single request. Only the selected material, task and language go to the configured Ollama server. Editing the material clears consent. Enter the title, summary and tags manually.

Compare both bodies. Removed lines are struck through and additions are underlined. The editor appends omitted web references and flags changed numbers. These are review aids. Verify citations, context, images and missing figures yourself. Discard the proposal or choose **Usar en el editor**. You can undo the last suggestion until you edit the text. Saving a draft and approving publication remain separate steps.

## Server configuration

Assistance is off by default. Set both private environment variables and restart the service to enable it:

- `PODOI_OLLAMA_ORIGIN` is a trusted server origin such as `https://ollama.example.com`. Omit credentials, path and trailing slash. Use HTTPS on shared networks.
- `PODOI_OLLAMA_MODEL` names a model already installed on that server.

Podoi disables extended thinking and keeps the connection active while waiting. It calls `/api/chat` without following redirects. Rendimiento is not required. Review your chosen server’s data retention and privacy practices. On failure, timeout after three minutes or missing configuration, the draft stays editable. Continue writing and save manually. Unset the variables to disable requests.

## Verification

Use the isolated test database, Playwright, Chromium and production build described in [the editor guide](editor.md). Run `node --test tests/assistant.mjs`. This uses a mock provider, loopback port 35201 and a disposable schema on `TEST_DATABASE_URL`. No live model is required.

To save a translation, apply the suggestion in the editor, enter a title in the target language and save the draft for review. Numbers are optional. Warnings about added or missing figures are advisory.
