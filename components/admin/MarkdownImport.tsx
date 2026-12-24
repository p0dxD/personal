import { useState } from "react";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { maxMarkdownBytes, parseMarkdown } from "@/lib/import-markdown";
import styles from "@/app/admin/studio.module.css";

type Draft = ReturnType<typeof parseMarkdown>;

async function readMarkdown(file: File) {
  if (!/\.(md|markdown|txt)$/i.test(file.name))
    throw new Error("Elija un archivo .md, .markdown o .txt.");
  if (file.size > maxMarkdownBytes) throw new Error("El archivo supera los 200 KiB.");
  const bytes = await file.arrayBuffer();
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("Guarde el archivo como UTF-8 y vuelva a intentarlo.");
  }
  return parseMarkdown(source, file.name.replace(/\.[^.]+$/, ""));
}

export default function MarkdownImport({ disabled, hasText, onApply }: {
  disabled: boolean;
  hasText: boolean;
  onApply: (draft: Draft) => void;
}) {
  const [draft, setDraft] = useState<Draft>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);

  async function preview(file: File) {
    setDraft(undefined);
    setApplied(false);
    setError("");
    setBusy(true);
    try {
      setDraft(await readMarkdown(file));
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo leer el archivo.");
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    if (!draft || disabled) return;
    if (hasText && !window.confirm("¿Reemplazar el título y el contenido del editor? Los cambios sin guardar se perderán.")) return;
    onApply(draft);
    setApplied(true);
    setDraft(undefined);
  }

  return (
    <details>
      <summary>Importar Markdown</summary>
      <p>Revise el archivo en este navegador. Solo se guardará cuando elija guardar el borrador.</p>
      <label>Archivo UTF-8 · .md, .markdown o .txt · hasta 200 KiB
        <input className="block w-full mt-2 file:cursor-pointer file:rounded-xl file:bg-white file:p-2 file:mr-2"
          type="file" accept=".md,.markdown,.txt" disabled={busy || disabled}
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void preview(file);
          }} />
      </label>
      {busy && <p role="status">Leyendo el archivo…</p>}
      {error && <p role="alert">{error}</p>}
      {applied && <p role="status">Texto importado. Revise el idioma y la sección antes de guardar.</p>}
      {draft && (
        <section aria-label="Vista previa del archivo">
          {draft.sanitized && <p>Se omitieron imágenes, HTML o enlaces incompatibles. Compruebe el resultado.</p>}
          <div className={styles.preview} style={{ maxHeight: "24rem" }}>
            <h2>{draft.title}</h2>
            <MarkdownRenderer content={draft.content} />
          </div>
          <p>Puede cambiar el título y el contenido después de importar. Se conservan los demás campos.</p>
          <nav>
            <button type="button" className={styles.primary} disabled={disabled} onClick={apply}>Usar este texto</button>
            <button type="button" onClick={() => setDraft(undefined)}>Descartar archivo</button>
          </nav>
        </section>
      )}
    </details>
  );
}
