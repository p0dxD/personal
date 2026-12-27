import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { query } from "./db";
import { prepareEditor } from "./posts";

export function reportSettings() {
  const origin = process.env.REPORTS_ORIGIN;
  const token = process.env.REPORTS_READER_TOKEN?.trim();
  const apps = [
    ...new Set(
      process.env.REPORTS_APPS?.split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  if (
    !origin ||
    !token ||
    !apps.length ||
    !apps.every((x) => /^[a-z0-9][a-z0-9-]{0,62}$/.test(x))
  )
    return null;
  try {
    const base = new URL(origin);
    if (base.protocol !== "https:" || base.origin !== origin) return null;
    return { origin, token, apps };
  } catch {
    return null;
  }
}
type Settings = NonNullable<ReturnType<typeof reportSettings>>;
type Counts = { version: number; pedidos: number; actualizaciones: number };
type Period = number | string;
function valid(period: Period) {
  return typeof period === "number"
    ? Number.isSafeInteger(period) && period > 0
    : typeof period === "string" &&
        /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(period);
}
function countsOK(row: Counts) {
  return (
    Number.isSafeInteger(row?.pedidos) &&
    row.pedidos > 0 &&
    Number.isSafeInteger(row.actualizaciones) &&
    row.actualizaciones >= 0 &&
    row.actualizaciones <= row.pedidos
  );
}

async function readTool(
  config: Settings,
  params: {
    name: "informe_leer";
    arguments: (
      | { app: string; version: number }
      | { app: string; mes: string }
    ) & { titulos?: boolean };
  },
) {
  // Stateless MCP with JSON responses. Never follow a redirect with a credential.
  const res = await fetch(config.origin + "/mcp", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: "Bearer " + config.token,
      "MCP-Protocol-Version": "2025-06-18",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params,
    }),
  });
  if (!res.ok || !res.body) throw Error("source");
  const reader = res.body.getReader();
  let size = 0,
    data = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > (params.arguments.titulos ? 524288 : 32768)) {
      await reader.cancel();
      throw Error("size");
    }
    data += decoder.decode(value, { stream: true });
  }
  const rpc = JSON.parse(data + decoder.decode());
  const c = rpc?.result?.structuredContent;
  if (
    rpc?.id !== 1 ||
    rpc.jsonrpc !== "2.0" ||
    rpc.error ||
    rpc.result?.isError ||
    !c
  )
    throw Error("invalid");
  return c;
}

async function readCounts(
  config: Settings,
  app: string,
  period: Period,
  details = false,
) {
  const c = await readTool(config, {
    name: "informe_leer",
    arguments: {
      ...(typeof period === "string"
        ? { app, mes: period }
        : { app, version: period }),
      ...(details ? { titulos: true } : {}),
    },
  });
  if (!countsOK(c)) throw Error("invalid");
  const rows: Counts[] = [];
  if (typeof period === "string") {
    if (
      c.mes !== period ||
      !Array.isArray(c.versiones) ||
      !c.versiones.length ||
      c.versiones.length > 100
    )
      throw Error("invalid");
    for (const row of c.versiones) {
      if (
        !countsOK(row) ||
        !Number.isSafeInteger(row.version) ||
        row.version < 1 ||
        rows.some((r) => r.version === row.version)
      )
        throw Error("invalid");
      rows.push(row);
    }
    if (
      rows.reduce((n, r) => n + r.pedidos, 0) !== c.pedidos ||
      rows.reduce((n, r) => n + r.actualizaciones, 0) !== c.actualizaciones
    )
      throw Error("invalid");
  } else if (c.version !== period) throw Error("invalid");
  return {
    pedidos: c.pedidos,
    actualizaciones: c.actualizaciones,
    rows,
    titles: details ? c.titulos : undefined,
    partial: c.parcial === true,
  };
}

let migration: Promise<void> | undefined;
async function prepareReports() {
  await prepareEditor();
  migration ??= (async () => {
    const { rows } = await query(
      "SELECT to_regclass('posts_report_key') AS ready",
    );
    if (!rows[0].ready)
      await query(
        await readFile(
          path.join(process.cwd(), "db/migrations/0002_reports.sql"),
          "utf8",
        ),
      );
  })().catch((err) => {
    migration = undefined;
    throw err;
  });
  await migration;
}

export async function importReport(app: string, version: Period) {
  const config = reportSettings();
  if (!config?.apps.includes(app) || !valid(version)) throw Error("selection");
  await prepareReports();
  const key = createHash("sha256")
    .update(JSON.stringify([config.origin, app, version]))
    .digest("hex");
  const find = async () =>
    (
      await query<{ id: number }>("SELECT id FROM posts WHERE report_key=$1", [
        key,
      ])
    ).rows[0]?.id;
  const existing = await find();
  if (existing) return existing;
  const counts = await readCounts(config, app, version);
  const monthly = typeof version === "string";
  const title = app + (monthly ? " · Resumen de " : " · Versión ") + version;
  const breakdown = counts.rows
    .map(
      (row) =>
        "- Versión " +
        row.version +
        " · Pedidos: " +
        row.pedidos +
        " · Actualizaciones de dependencias: " +
        row.actualizaciones,
    )
    .join("\n");
  const content = [
    "## Qué construí",
    "[Describa el resultado para quien usa la aplicación.]",
    "## Qué cambió",
    monthly ? breakdown : "La versión " + version + " pasó la verificación.",
    "## Datos",
    "Pedidos publicados: " +
      counts.pedidos +
      ". De ellos, actualizaciones de dependencias: " +
      counts.actualizaciones +
      ".",
    "Fuente: Libreta de " +
      app +
      (monthly ? ", mes UTC " : ", versión ") +
      version +
      ".",
    ...(monthly
      ? [
          "Los datos corresponden al historial disponible al importar y pueden cubrir solo parte del mes.",
        ]
      : []),
    "## Mejoras",
    "[Explique qué mejoró y cómo lo comprobó.]",
  ].join("\n\n");
  // Concurrent imports must never overwrite a draft.
  const result = await query<{ id: number }>(
    "INSERT INTO posts (slug,title,content,language,section,published,report_key) VALUES ($1,$2,$3,'es','blog',false,$4) ON CONFLICT (report_key) DO NOTHING RETURNING id",
    [
      app + (monthly ? "-mes-" : "-v") + version + "-" + key.slice(0, 10),
      title,
      content,
      key,
    ],
  );
  const id = result.rows[0]?.id ?? (await find());
  if (!id) throw Error("save");
  return id;
}

// Recognize generated slugs without a migration on ordinary editor visits.
export function reportSource(slug: string) {
  const config = reportSettings();
  if (!config) return;
  const match = /^(.+)-(?:v([1-9]\d*)|mes-(\d{4}-\d{2}))-([a-f0-9]{10})$/.exec(
    slug,
  );
  if (!match || !config.apps.includes(match[1])) return;
  const app = match[1],
    version = match[3] ?? Number(match[2]);
  if (!valid(version)) return;
  const key = createHash("sha256")
    .update(JSON.stringify([config.origin, app, version]))
    .digest("hex");
  if (key.slice(0, 10) !== match[4]) return;
  return { app, version };
}

export async function reportChanges(app: string, version: Period) {
  const config = reportSettings();
  if (!config?.apps.includes(app) || !valid(version)) throw Error("selection");
  const data = await readCounts(config, app, version, true);
  const versions =
    typeof version === "string" ? data.rows.map((r) => r.version) : [version];
  const rows = data.titles ?? [];
  if (!Array.isArray(rows) || rows.length > 100) throw Error("invalid");
  const titles = new Set<string>();
  let partial = data.partial;
  for (const item of rows) {
    if (
      !versions.includes(item?.version) ||
      typeof item.titulo !== "string" ||
      Array.from(item.titulo).length > 500
    ) {
      partial = true;
      continue;
    }
    const title = item.titulo.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
    if (title)
      titles.add(
        typeof version === "string"
          ? "Versión " + item.version + " · " + title
          : title,
      );
  }
  return { titles: [...titles], partial };
}
