"use client";
import PhotoLibrary from "./PhotoLibrary";

import { useLayoutEffect, useRef, useState } from "react";
import VisualEditor from "./VisualEditor";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import styles from "@/app/admin/studio.module.css";

type Props = {
  content: string;
  language: "es" | "en";
  title: string;
  excerpt: string;
  onChange: (value: string) => void;
};

type Selection = { start: number; end: number; text: string };

export default function WritingDesk({
  content,
  language,
  title,
  excerpt,
  onChange,
}: Props) {
  const [visual,setVisual]=useState(false);
  const unsupported = /~~[^~]|^ *\[.+\]:|^ *[-*+] +\[[ xX]\]|^ *\|?.*---+ *\||<\/?[a-z][^>]*>/im.test(content);
  const area = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<Selection & { image: boolean }>();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [last, setLast] = useState<{
    before: string;
    after: string;
    range: Selection;
  }>();
  const [wide, setWide] = useState(false);
  const es = language === "es";

  function selection(): Selection {
    const { selectionStart: start, selectionEnd: end } = area.current!;
    return { start, end, text: content.slice(start, end) };
  }

  // Apply the range as React commits the new value. Waiting for the next
  // frame can replace a newer selection made by the author in the meantime.
  const pendingRange = useRef<[number, number] | null>(null);
  useLayoutEffect(() => {
    const range = pendingRange.current;
    if (!range) return;
    pendingRange.current = null;
    area.current?.focus();
    area.current?.setSelectionRange(...range);
  });

  function insert(
    range: Selection,
    replacement: string,
    offset = 0,
    length = replacement.length,
  ) {
    const after =
      content.slice(0, range.start) + replacement + content.slice(range.end);
    setLast({ before: content, after, range });
    pendingRange.current = [range.start + offset, range.start + offset + length];
    onChange(after);
  }

  function inline(marker: string) {
    const range = selection();
    const text = range.text || (es ? "texto" : "text");
    const { start, end } = range;
    if (
      range.text &&
      start >= marker.length &&
      content.slice(start - marker.length, start) === marker &&
      content.slice(end, end + marker.length) === marker
    ) {
      insert(
        { ...range, start: start - marker.length, end: end + marker.length },
        text,
      );
    } else insert(range, marker + text + marker, marker.length, text.length);
  }

  function block(kind: "heading" | "list" | "steps" | "tip" | "code") {
    const selected = selection();
    const start = selected.start === 0 ? 0 : content.lastIndexOf("\n", selected.start - 1) + 1;
    const next = content.indexOf("\n", selected.end);
    const end = selected.text.endsWith("\n")
      ? selected.end - 1
      : next < 0
        ? content.length
        : next;
    const raw = content.slice(start, end);
    const text =
      raw ||
      (kind === "code" ? (es ? "código" : "code") : es ? "Texto" : "Text");
    const range = { start, end, text: raw };
    if (kind === "code") {
      const fence = "~".repeat(
        Math.max(
          3,
          ...Array.from(text.matchAll(/~+/g), (m) => m[0].length + 1),
        ),
      );
      insert(
        range,
        fence + "\n" + text + "\n" + fence,
        fence.length + 1,
        text.length,
      );
      return;
    }
    const prefix =
      kind === "heading"
        ? "## "
        : kind === "tip"
          ? es
            ? "> **Consejo:** "
            : "> **Tip:** "
          : kind === "steps"
            ? "1. "
            : "- ";
    const lines = text.split("\n");
    const result = lines
      .map((line, i) => {
        if (!line) return line;
        if (kind === "tip" && i) return "> " + line;
        const mark = kind === "steps" ? i + 1 + ". " : prefix;
        return mark + line.replace(/^(?:#{1,6} |[-*+] )/, "");
      })
      .join("\n");
    insert(
      range,
      result,
      raw ? 0 : prefix.length,
      raw ? result.length : text.length,
    );
  }

  function openLink(image: boolean) {
    const range = selection();
    setTarget({ ...range, image });
    setLabel(range.text.replace(/\s+/g, " "));
    setUrl("");
    setError("");
    dialog.current?.showModal();
  }

  function addLink() {
    if (!target) return;
    let address: URL;
    try {
      address = new URL(url.trim());
      if (address.protocol !== "https:" || address.username || address.password)
        throw Error();
    } catch {
      setError(
        "Escriba una dirección completa que empiece con https:// y no contenga credenciales.",
      );
      return;
    }
    if (!label.trim()) {
      setError("Describa el contenido antes de insertarlo.");
      return;
    }
    const caption = label.trim().replace(/([\\[\]*_`])/g, "\\$1");
    const href = address.href.replaceAll("(", "%28").replaceAll(")", "%29");
    dialog.current?.close();
    insert(
      target,
      (target.image ? "!" : "") + "[" + caption + "](" + href + ")",
    );
  }

  return (
    <section className={styles.desk} aria-label="Redacción">
      <button type="button" disabled={unsupported} onClick={()=>setVisual(!visual)}>
        {visual && !unsupported ? (es?"Editar Markdown":"Edit Markdown") : (es?"Editor visual":"Visual editor")}
      </button>
      {unsupported && <p>{es?"Conserve el formato especial de este artículo editándolo en Markdown.":"Edit in Markdown to preserve special formatting."}</p>}
      {visual && !unsupported ? <VisualEditor key={language} content={content} es={es} onChange={onChange}/> : <>
      <div
        className={styles.tools}
        role="group"
        aria-label="Formato del contenido"
      >
        <button type="button" onClick={() => inline("**")}>
          <strong>Negrita</strong>
        </button>
        <button type="button" onClick={() => inline("*")}>
          <em>Cursiva</em>
        </button>
        <button type="button" onClick={() => block("heading")}>
          Subtítulo
        </button>
        <button type="button" onClick={() => block("list")}>
          Lista
        </button>
        <button type="button" onClick={() => block("steps")}>
          Pasos
        </button>
        <button type="button" onClick={() => block("tip")}>
          Consejo
        </button>
        <button type="button" onClick={() => block("code")}>
          Código
        </button>
        <button type="button" onClick={() => openLink(false)}>
          Enlace
        </button>
        <PhotoLibrary es={es} onPick={(src,alt)=>{
          const caption=alt.replace(/([\\[\]*_`])/g,"\\$1");
          insert(selection(),"!["+caption+"]("+src+")");
        }}/>
        <button type="button" onClick={() => openLink(true)}>
          Imagen
        </button>
        <button
          type="button"
          disabled={!last || content !== last.after}
          onClick={() => {
            if (!last) return;
            pendingRange.current = [last.range.start, last.range.end];
            onChange(last.before);
            setLast(undefined);
          }}
        >
          Deshacer formato
        </button>
      </div>
      <p>
        Seleccione texto o coloque el cursor en una línea y elija el formato.
      </p>
      <div className={wide ? undefined : styles.columns}>
        <label>
          Contenido en Markdown
          <textarea
            ref={area}
            name="content"
            required
            value={content}
            rows={wide ? 8 : 17}
            lang={language}
            onChange={(e) => {
              setLast(undefined);
              onChange(e.target.value);
            }}
            onKeyDown={(e) => {
              if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
              const key = e.key.toLowerCase();
              if (!["b", "i", "k"].includes(key)) return;
              e.preventDefault();
              if (key === "k") openLink(false);
              else inline(key === "b" ? "**" : "*");
            }}
          />
        </label>
        <div>
          <button
            type="button"
            aria-pressed={wide}
            onClick={() => setWide(!wide)}
          >
            {wide ? "Volver a vista dividida" : "Ampliar vista previa"}
          </button>
          <div
            className={styles.preview}
            role="region"
            aria-label="Vista previa del artículo"
            lang={language}
          >
            <h2>{title}</h2>
            <p>{excerpt}</p>
            <MarkdownRenderer content={content} articleTitle={title || " "} />
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        className={styles.linkBox}
        aria-label={target?.image ? "Insertar imagen" : "Insertar enlace"}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addLink();
          }
        }}
      >
        <h2>{target?.image ? "Insertar imagen" : "Insertar enlace"}</h2>
        <label>
          {target?.image ? "Descripción de la imagen" : "Texto del enlace"}
          <input value={label} onChange={(e) => setLabel(e.target.value)} />
        </label>
        <label>
          Dirección HTTPS
          <input
            value={url}
            inputMode="url"
            placeholder="https://"
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        {target?.image && (
          <p>
            Use una imagen pública. La vista previa la solicitará al sitio donde
            está alojada.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="button" className={styles.primary} onClick={addLink}>
          Insertar
        </button>{" "}
        <button type="button" onClick={() => dialog.current?.close()}>
          Cancelar
        </button>
      </dialog></>}
    </section>
  );
}
