# Optional writing assistance

Choose the draft language in the private editor. Open **Asistencia opcional de escritura**, then copy the current body or paste a report, conversation or excerpt. When creating a linked translation, **Copiar original** also copies the original body. Choose **Redactar** to draft or **Traducir** to translate.

Remove sensitive material before sending. Check the consent box and request a proposal to authorize a single request. Only the selected material, task and language go to the configured Ollama server. Editing the material clears consent. In body-only modes, enter the title, summary and tags manually.

Compare both bodies. Removed lines are struck through and additions are underlined. The editor appends omitted web references and flags changed numbers. These are review aids. Verify citations, context, images and missing figures yourself. Discard the proposal or choose **Usar en el editor**. You can undo the last suggestion until you edit the text. Saving a draft and approving publication remain separate steps.

## From a report to two drafts

1. Add reviewed recent changes and explain the reason, problem and verified outcome.
2. Open the assistant and choose **Preparar artículo completo**. Review the material, consent and request a proposal. Ollama suggests a title, summary, tags and first-person body.
3. Review all four fields and confirm facts. Apply the suggestion to edit it before saving. If the form changed while waiting, request a fresh suggestion with updated material.
4. Save the draft. From review, choose **Crear versión en inglés** and then **Preparar traducción completa** in the assistant. Review and authorize this second request. An existing translation opens for editing instead.
5. Review and publish each language separately. Ollama returns labeled text. Missing titles, summaries or tags retain their current values with a warning. If the body cannot be identified, edit the recovered text and choose “Comparar sin volver a enviar” to compare it locally without another request. Apply it only after review. Truncated responses are rejected. HTTP 500 indicates a server failure at Ollama. Nothing is resent automatically.

## Server configuration

Assistance is off by default. Set both private environment variables and restart the service to enable it:

- `PODOI_OLLAMA_ORIGIN` is a trusted server origin such as `https://ollama.example.com`. Omit credentials, path and trailing slash. Use HTTPS on shared networks.
- `PODOI_OLLAMA_MODEL` names a model already installed on that server.

Podoi disables extended thinking and keeps the connection active while waiting. It calls `/api/chat` without following redirects. Rendimiento is not required. Review your chosen server’s data retention and privacy practices. On failure, timeout after three minutes or missing configuration, the draft stays editable. Continue writing and save manually. Unset the variables to disable requests.

## Verification

Use the isolated test database, Playwright, Chromium and production build described in [the editor guide](editor.md). Run `node --test tests/assistant.mjs`. This uses a mock provider, loopback port 35201 and a disposable schema on `TEST_DATABASE_URL`. No live model is required.

To save a translation, apply the suggestion in the editor, enter a title in the target language and save the draft for review. Numbers are optional. Warnings about added or missing figures are advisory.

## Choosing a writing style

Under **Preparar artículo completo**, choose a personal story, technical article, tutorial or thematic monthly summary. Preparing a recognized monthly report suggests the monthly style. Add only known facts about the problem, the change and how you verified it to the material. Skip unknowns.

**Incluir versiones y estadísticas** tells the model whether to mention release numbers and statistics. When unchecked, recognized release labels and counts from the report template are removed from the outgoing material. Free-form text may still contain figures. Remove private data before authorizing. Changing an option requires fresh consent. Check the figures and your account of events even when you request a summary without numbers.

Questions marked for review appear under **Preguntas para usted** outside the article. Answer below each question, check **Revisar envío completo**, authorize and choose **Regenerar con mis respuestas**. Only answered questions are included. Answers stay on screen after a failed request and clear when switching tasks or leaving. Preview the result before applying it. Check for unmarked questions too. Translation preserves the original without applying drafting preferences.

Full article checks consider the title, excerpt, tags and body together. Omitted figures appear in an informational note. Continue if you left them out intentionally. Check new figures against your sources.
