"use client";

import ReactMarkdown from "react-markdown";
import { withoutReportFigures } from "@/lib/editor-material";
import { reviewEvidence } from "@/lib/editor-evidence";
import { useState } from "react";
import styles from "@/app/admin/studio.module.css";

import type { Post } from "@/lib/posts";

type Fields = { title: string; excerpt: string; tags: string };
function describe(fields: Fields) {
  return "Título: " + fields.title + "\nResumen: " + fields.excerpt + "\nEtiquetas: " + fields.tags;
}

type Props = {
  content: string;
  language: "es" | "en";
  fields: Fields;
  original?: Post;
  onApply: (value: string, fields?: Fields) => void;
};

type Proposal = {
  previous: string;
  previousFields: Fields;
  fields?: Fields;
  body: string;
  warnings: string[];
  omitted?: string[];
};

function Comparison({ before, after }: { before: string; after: string }) {
  const existing = new Set(before.split("\n"));
  const proposed = new Set(after.split("\n"));
  return (
    <div className={styles.columns}>
      <div><b>Contenido actual</b>
        <pre>{before.split("\n").map((line, i) =>
          <span key={i}>{proposed.has(line) ? line : <del>{line}</del>}{"\n"}</span>)}</pre>
      </div>
      <div><b>Propuesta</b>
        <pre>{after.split("\n").map((line, i) =>
          <span key={i}>{existing.has(line) ? line : <ins>{line}</ins>}{"\n"}</span>)}</pre>
      </div>
    </div>
  );
}

export default function EditorialAssistant({ content, language, fields, original, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [material, setMaterial] = useState("");
  const [mode, setMode] = useState(original ? "translate" : "draft");
  const [voice, setVoice] = useState("personal");
  const [details, setDetails] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const writing = mode === "article" || mode === "draft";
  const [answers, setAnswers] = useState<Record<string,string>>({});
  const starters = ["¿Qué quería resolver?", "¿Qué cambió para quien lo usa?", "¿Cómo lo comprobó?"];
  const questions = [...new Set([...starters, ...notes, ...Object.keys(answers)])];
  const answered = writing ? questions.filter(q => answers[q]?.trim()) : [];
  const base = writing && !details ? withoutReportFigures(material) : material;
  const outgoing = [base, ...answered.map(q => q + "\nRespuesta del autor: " + answers[q].trim())].join("\n\n");
  const [consent, setConsent] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal>();
  const [recovery, setRecovery] = useState<{text: string; previous: string}>();
  const [undo, setUndo] = useState<Proposal>();

  const same = (a: Fields, b: Fields) => a.title === b.title && a.excerpt === b.excerpt && a.tags === b.tags;
  const stale = proposal && (content !== proposal.previous ||
    (proposal.fields && !same(fields, proposal.previousFields)));
  const full = mode === "article" || mode === "translation";

  function prepareFull() {
    const meta = original ? {title:original.title, excerpt:original.excerpt, tags:original.tags.join(", ")} : fields;
    if (!original && /mes UTC|resumen de \d{4}-\d{2}/i.test(content + fields.title)) setVoice("monthly");
    setMode(original ? "translation" : "article");
    select(describe(meta) + "\n\n" + (original?.content ?? content));
  }

  function select(value: string) {
    setMaterial(value);
    setConsent(false);
    setProposal(undefined);
    setRecovery(undefined);
    setError("");
  }

  async function requestProposal() {
    if (!consent || waiting) return;
    setConsent(false);
    setWaiting(true);
    setError("");
    try {
      const response = await fetch("/api/editor/proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: outgoing, language, mode, consent, ...(writing ? {voice, details} : {}) }),
      });
      const result = await response.json();
      if (response.ok && !result.error) {
        setNotes(result.notes ?? []);
        setProposal(undefined);
        setRecovery(undefined);
      }
      if (!response.ok || result.error) setError(result.error || "No se obtuvo una propuesta. Su texto sigue en el editor.");
      else if (full && result.unparsed) setRecovery({text: result.unparsed, previous: content});
      else if (full && !result.fields) setError("La propuesta llegó incompleta. Su borrador se conserva.");
      else setProposal({ previous: content, previousFields: fields, fields: result.fields ? { ...fields, ...result.fields } : undefined, body: result.proposal, warnings: result.warnings, omitted: result.omitted });
    } catch {
      setError("Se interrumpió la conexión. Su texto sigue en el editor.");
    } finally {
      setWaiting(false);
    }
  }

  return (
    <details onToggle={e => { setOpen(e.currentTarget.open); setConsent(false); }}>
      <summary>Asistencia opcional de escritura</summary>
      {open && <>
        <p>Elija el material para Ollama. Puede quitar datos privados o pegar solo parte de una conversación o un informe.</p>
        <fieldset disabled={waiting}>
          <button type="button" className={styles.primary} onClick={prepareFull}>
            {original ? "Preparar traducción completa" : "Preparar artículo completo"}
          </button>
          <p>Incluye título, resumen, etiquetas y contenido. Revise el material y añada el motivo del cambio y cómo lo comprobó si faltan esos datos.</p>
          <button type="button" onClick={() => select(content)}>Copiar contenido actual</button>{" "}
          {original && <button type="button" onClick={() => select(original.content)}>Copiar original</button>}
          <label>Material que se enviará
            <textarea rows={6} value={material} onChange={e => select(e.target.value)} />
          </label>
          <label>Tarea
            <select value={mode} onChange={e => { setMode(e.target.value); setNotes([]); setAnswers({}); select(material); }}>
              <option value="article">Redactar artículo completo</option>
              <option value="translation">Traducir artículo completo</option>
              <option value="draft">Redactar</option>
              <option value="translate">Traducir</option>
            </select>
          </label>
          {writing && <>
            <label>Estilo de redacción
              <select value={voice} onChange={e => { setVoice(e.target.value); select(material); }}>
                <option value="personal">Artículo personal</option>
                <option value="polish">{language==="es"?"Pulir sin cambiar mi voz":"Polish in my voice"}</option>
                <option value="technical">Artículo técnico</option>
                <option value="tutorial">Tutorial paso a paso</option>
                <option value="monthly">Resumen mensual por temas</option>
              </select>
            </label>
            <label><input type="checkbox" checked={details} onChange={e => { setDetails(e.target.checked); select(material); }} /> Incluir versiones y estadísticas en la propuesta</label>
            <section className={styles.questions}>
              <h3>{notes.length ? "Preguntas para usted" : "Contexto opcional"}</h3>
              <p>Responda solo lo que sepa. Las respuestas se incluyen en la solicitud y se conservan aquí hasta cambiar de tarea o salir.</p>
              {questions.map(q => <label key={q}>
                <span>{q}</span>
                <textarea rows={2} value={answers[q] ?? ""} onChange={e => {
                  setAnswers({...answers, [q]: e.target.value});
                  setConsent(false);
                }} />
              </label>)}
            </section>
            {base !== material && <p>Se quitaron del envío las cifras reconocidas del informe. El original sigue intacto.</p>}
            <details><summary>Revisar envío completo</summary><pre>{outgoing}</pre></details>
          </>}
          <p>Idioma de destino del borrador · {language === "es" ? "Español" : "Inglés"}</p>
          {outgoing.length > 16000 && <p role="alert">Reduzca el material a 16 000 caracteres o menos.</p>}
          <label>
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />{" "}
            Autorizo enviar este material al servidor de Ollama configurado para esta solicitud.
          </label>
          <button type="button" onClick={requestProposal}
            disabled={!consent || !base.trim() || outgoing.length > 16000 || waiting}>
            {waiting ? "Preparando propuesta… Puede tardar hasta tres minutos." : answered.length && (proposal || notes.length || recovery) ? "Regenerar con mis respuestas" : "Solicitar propuesta"}
          </button>
        </fieldset>
        {writing && notes.length > 0 && <p role="status">Hay preguntas nuevas arriba, en «Preguntas para usted».</p>}
        {error && <p role="alert">{error}</p>}
        {recovery && <article>
          <h2>Revise la respuesta de Ollama</h2>
          <p>No se distinguió el cuerpo del artículo. Deje abajo solo el texto que quiera comparar. Se conservarán el título, el resumen y las etiquetas del editor.</p>
          <label>Texto recuperado
            <textarea rows={10} value={recovery.text} onChange={e => setRecovery({...recovery, text: e.target.value})} />
          </label>
          <button type="button" disabled={!recovery.text.trim()} onClick={() => {
            const checked = reviewEvidence(material, recovery.text.trim(), language);
            setProposal({previous: recovery.previous, previousFields: fields, body: checked.proposal, warnings: checked.warnings, omitted: checked.omitted});
            setRecovery(undefined);
          }}>Comparar sin volver a enviar</button>{" "}
          <button type="button" onClick={() => setRecovery(undefined)}>Descartar respuesta</button>
        </article>}
        {proposal && <article>
          <h2>Revise los cambios</h2>
          <section className={styles.readingPreview} aria-label="Vista de lectura">
            <small>Vista de lectura</small>
            {proposal.fields?.title && <h3>{proposal.fields.title}</h3>}
            {proposal.fields?.excerpt && <p className={styles.intro}>{proposal.fields.excerpt}</p>}
            <ReactMarkdown components={{img: ({alt}) => <span>{alt}</span>, a: ({children}) => <span>{children}</span>}}>{proposal.body}</ReactMarkdown>
          </section>
          <p>Las líneas tachadas salen del borrador y las subrayadas se agregan. Verifique las cifras y fuentes contra el material enviado.</p>
          {!!proposal.omitted?.length && <p role="status" className={styles.omitted}>
            Cifras que no se incluyeron en la propuesta: {proposal.omitted.join(", ")}.
            Si las omitió a propósito, puede continuar.
          </p>}
          {proposal.warnings.map(warning => <p role="alert" key={warning}>{warning}</p>)}
          {proposal.fields && <Comparison before={describe(proposal.previousFields)} after={describe(proposal.fields)} />}
          <Comparison before={proposal.previous} after={proposal.body} />
          {stale && <p role="alert">El borrador cambió. Solicite otra propuesta para conservar sus cambios.</p>}
          <p>Para guardar esta propuesta, pulse «Usar en el editor» y después «Guardar borrador y revisar». {!proposal.fields && "El título se escribe por separado."}</p>
          <button type="button" disabled={waiting || Boolean(stale)} onClick={() => {
            setUndo(proposal);
            onApply(proposal.body, proposal.fields);
            setProposal(undefined);
          }}>Usar en el editor</button>{" "}
          <button type="button" onClick={() => setProposal(undefined)}>Descartar</button>
        </article>}
        {undo && content === undo.body && (!undo.fields || same(fields, undo.fields)) && <p role="status">
          El cambio aún no se ha guardado.{" "}
          <button type="button" onClick={() => { onApply(undo.previous, undo.fields ? undo.previousFields : undefined); setUndo(undefined); }}>Deshacer propuesta</button>
        </p>}
      </>}
    </details>
  );
}
