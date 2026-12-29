"use client";

import LocalRecovery, {type Snapshot} from "./LocalRecovery";
import CoverPicker from "./CoverPicker";
import EditorialAssistant from "./EditorialAssistant";
import ReportChanges from "./ReportChanges";
import { useActionState, useState, useRef, useSyncExternalStore } from "react";
import WritingDesk from "./WritingDesk";
import type { Post } from "@/lib/posts";
import styles from "@/app/admin/studio.module.css";
import { slugify } from "./slug";
import MarkdownImport from "./MarkdownImport";

type Props = {
  recoverySecret: string;
  scope: string;
  navigation: React.ReactNode;
  report?: { app: string; version: number | string };
  action: (previous: string, form: FormData) => Promise<string | number>;
  post?: Post;
  source?: Post;
};

// The server-rendered controls must wait for their controlled values and
// recovery handlers before accepting the first keystroke.
const subscribe = () => () => {};
const ready = () => true;
const loading = () => false;

const outline = {
  es: "## Qué construí\n\n\n## Qué cambió\n\n\n## Datos\n\n\n## Mejoras\n\n",
  en: "## What I built\n\n\n## What changed\n\n\n## Data\n\n\n## Improvements\n\n",
};

export default function PostEditor({ recoverySecret, scope, navigation, action, post, source, report }: Props) {
  const [coverBusy, setCoverBusy] = useState(false);
  const hydrated = useSyncExternalStore(subscribe, ready, loading);
  const savedRef = useRef<() => void>(()=>{});
  const [cover, setCover] = useState(post?.cover ?? source?.cover ?? "");
  const [error, save, pending] = useActionState(async (previous:string, form:FormData) => {
    if (!navigator.onLine) return "Sin conexión. Vuelva a intentar guardar en Podoi cuando recupere la conexión.";
    const result = await action(previous, form);
    if (typeof result === "string") return result;
    savedRef.current();
    window.location.replace("/admin/posts/"+result+"/review");
    return "";
  }, "");
  const [language, setLanguage] = useState(post?.language ?? (source?.language === "es" ? "en" : "es"));
  const [section, setSection] = useState(post?.section ?? source?.section ?? "blog");
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [tags, setTags] = useState(post?.tags.join(", ") ?? "");
  const [text, setText] = useState(post?.content);
  const content = text ?? (section === "blog" ? outline[language] : "");
  const missing = !title.trim() ? "Escriba el título" :
    !post && !slugify(slug ?? title) ? "Revise la dirección" :
    !content.trim() ? "Añada el contenido" : "";
  const fixed = Boolean(post || source);
  function restore(copy:Snapshot) {
    if (!fixed) {setLanguage(copy.language);setSection(copy.section);}
    if (!post) setSlug(copy.slug);
    setTitle(copy.title);setExcerpt(copy.excerpt);setTags(copy.tags);setText(copy.content);setCover(copy.cover);
  }

  return (
    <main className={styles.studio} lang="es">
      {navigation}
      <h1>{post ? "Editar borrador" : source ? "Crear traducción" : "Nueva entrada"}</h1>
      <LocalRecovery secret={recoverySecret} scope={scope} revision={post?.revision ?? source?.revision ?? 0}
        snapshot={{language,section,title,slug,excerpt,tags,content,cover}} restore={restore} savedRef={savedRef} />
      {source && <details><summary>Consultar original · {source.title}</summary>
        <pre lang={source.language}>{source.content}</pre></details>}
      {report && <ReportChanges {...report} content={content} onApply={setText} />}
      <MarkdownImport
        disabled={pending || coverBusy}
        hasText={Boolean(title || text)}
        onApply={draft => {
          setTitle(draft.title);
          setText(draft.content);
        }}
      />
      <form action={save} onSubmit={e => { if (coverBusy) e.preventDefault(); }}>
        {!hydrated && <p role="status">Preparando el editor…</p>}
        <fieldset disabled={!hydrated || pending} style={{minWidth:0}}>
        <div className={styles.columns}>
          <label>Idioma
            <select name="language" value={language} disabled={fixed}
              onChange={e => setLanguage(e.target.value === "es" ? "es" : "en")}>
              <option value="es">Español</option><option value="en">Inglés</option>
            </select>
          </label>
          <label>Sección
            <select name="section" value={section} disabled={fixed}
              onChange={e => setSection(e.target.value === "tutorial" ? "tutorial" : "blog")}>
              <option value="blog">Bitácora</option><option value="tutorial">Tutoriales</option>
            </select>
          </label>
        </div>
        <label>Título
          <input name="title" required value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <CoverPicker title={title} excerpt={excerpt} english={language==="en"} cover={cover} setCover={setCover} initial={post?.cover ?? source?.cover} tutorial={section === "tutorial"} onBusy={setCoverBusy} />
        <label>Dirección única por idioma
          <input name="slug" required readOnly={Boolean(post)} value={slug ?? slugify(title)}
            onChange={e => setSlug(e.target.value)} />
        </label>
        <label>Resumen
          <input name="excerpt" value={excerpt} onChange={e => setExcerpt(e.target.value)} />
        </label>
        <label>Etiquetas separadas por comas
          <input name="tags" value={tags} onChange={e => setTags(e.target.value)} />
        </label>
        <WritingDesk content={content} language={language} title={title} excerpt={excerpt} onChange={setText} />
        <EditorialAssistant key={language + section} content={content} language={language}
          fields={{title, excerpt, tags}} original={source} onApply={(body, fields) => {
            setText(body);
            if (fields) {
              setTitle(fields.title);
              setExcerpt(fields.excerpt);
              setTags(fields.tags);
            }
          }} />
        {missing && <p role="status">{missing} para guardar el borrador.</p>}
        {error && <p role="alert">{error}</p>}
        <button className={styles.primary} disabled={pending || coverBusy}>
          {pending ? "Guardando…" : "Guardar borrador y revisar"}
        </button>
        </fieldset>
        <p>La publicación requiere su aprobación en el siguiente paso.</p>
      </form>
    </main>
  );
}
