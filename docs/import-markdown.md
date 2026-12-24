# Import a local Markdown draft

1. In the private editor, open a new entry or edit an existing draft. For a new entry, choose **Idioma** and **Sección**. Existing entries keep their language, section and permanent address.
2. Open **Importar Markdown** and select a UTF-8 file with a `.md`, `.markdown` or `.txt` extension, up to 200 KiB. The first heading supplies the title if the file starts with a level-one heading. Otherwise the file name supplies it.
3. Review the preview. The editor strips raw HTML and image elements, preserves alternative text, and keeps HTTP, HTTPS, mail, fragment and site-root links. Code examples in backticks or fenced blocks remain literal. Check the wording, links, private details and data sources.
4. Choose **Usar este texto**. If you have already typed a title or body, confirm before replacing them. Cancel to keep your edits. The import never overwrites an existing summary, custom address or tags.
5. Check the language and section, then choose **Guardar borrador y revisar** when ready. Only a separate approval can publish a revision.

After the editor loads, previewing and importing work locally without a network connection. Saving requires the Podoi server. The importer does not contact the report source. If decoding fails, export as UTF-8. If the file is too large, split it before importing.

## Verification

Follow [the editor test instructions](editor.md#local-verification). The browser suite imports a sample change report from `tests/fixtures/rendimiento.md` while offline, checks that the draft stays private and verifies that an unsafe file cannot load external images, execute code or replace edits without confirmation.
