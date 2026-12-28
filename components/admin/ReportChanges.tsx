"use client";

import { useState } from "react";
import { listChanges } from "@/app/admin/informes/actions";

type Row = { title: string; selected: boolean; kind: string };

function asLine(row: Row) {
  // Keep the selected title literal even if it contains Markdown or HTML.
  const text = row.title.trim().replace(/([\\`*_{}[\]()<>#!|~&])/g, "\\$1");
  return "- **" + row.kind + ":** " + text;
}

export default function ReportChanges({
  app,
  version,
  content,
  onApply,
}: {
  app: string;
  version: number | string;
  content: string;
  onApply: (text: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function load() {
    setBusy(true);
    setNotice("");
    try {
      const result = await listChanges(app, version);
      if (!result) throw Error();
      const { titles, partial } = result;
      setRows(
        titles.map((title) => ({ title, selected: false, kind: "Cambio" })),
      );
      setNotice(
        partial
          ? "La lista está incompleta. Revise los cambios disponibles."
          : titles.length
            ? ""
            : "No hay títulos disponibles para esta selección. Puede continuar con los conteos.",
      );
    } catch {
      setNotice(
        "No se pudo consultar la Libreta. Su borrador sigue disponible.",
      );
    } finally {
      setBusy(false);
    }
  }
  function edit(index: number, change: Partial<Row>) {
    setRows(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
    setNotice("");
  }
  const lines = [
    ...new Set(rows.filter((r) => r.selected && r.title.trim()).map(asLine)),
  ].filter((line) => !content.split("\n").includes(line));
  function add() {
    const heading = /^## Qué cambió[ \t]*$/m;
    const list = lines.join("\n");
    onApply(
      heading.test(content)
        ? content.replace(heading, (h) => h + "\n\n" + list)
        : content.trimEnd() + "\n\n## Qué cambió\n\n" + list,
    );
    setNotice(
      "Cambios añadidos al editor. Revise el texto antes de guardar o solicitar una propuesta.",
    );
  }
  return (
    <details>
      <summary>
        Cambios de {app} · {typeof version === "string" ? "Mes" : "Versión"}{" "}
        {version}
      </summary>
      <p>
        Consulte los títulos publicados que conserva la Libreta. Pueden contener
        datos privados. Edite y seleccione solo lo que quiera incluir.
      </p>
      {!rows.length && (
        <button type="button" disabled={busy} onClick={load}>
          {busy ? "Consultando…" : "Consultar cambios"}
        </button>
      )}
      {rows.map((row, i) => (
        <article key={i}>
          <label>
            <input
              type="checkbox"
              checked={row.selected}
              onChange={(e) => edit(i, { selected: e.target.checked })}
            />{" "}
            Incluir cambio {i + 1}
          </label>
          <label>
            Descripción {i + 1}
            <textarea
              rows={2}
              maxLength={1050}
              value={row.title}
              onChange={(e) =>
                edit(i, {
                  title: e.target.value.replace(/\s*[\r\n]+\s*/g, " "),
                })
              }
            />
          </label>
          <label>
            Tipo de cambio {i + 1}
            <select
              value={row.kind}
              onChange={(e) => edit(i, { kind: e.target.value })}
            >
              {[
                "Cambio",
                "Función nueva",
                "Corrección",
                "Mejora",
                "Dependencia",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </article>
      ))}
      {rows.length > 0 && (
        <button type="button" disabled={!lines.length} onClick={add}>
          Añadir al borrador ({lines.length})
        </button>
      )}
      <p role="status">{notice}</p>
    </details>
  );
}
