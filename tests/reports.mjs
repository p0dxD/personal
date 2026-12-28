// Run only against an isolated test database. See docs/editor.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, cp } from "node:fs/promises";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import pg from "pg";

const { chromium } = createRequire(import.meta.url)("playwright");
const endpoint = "http://127.0.0.1:35203";

test("Report import · isolated PostgreSQL and Next standalone", async (t) => {
  assert.ok(
    process.env.TEST_DATABASE_URL,
    "Set TEST_DATABASE_URL for an isolated database",
  );
  const schema = "editor_" + randomUUID().replaceAll("-", "");
  const url = new URL(process.env.TEST_DATABASE_URL);
  url.searchParams.set("options", "-c search_path=" + schema);
  const db = new pg.Client({ connectionString: url.href });
  await db.connect();
  await db.query("CREATE SCHEMA " + schema);
  t.after(async () => {
    await db.query("DROP SCHEMA " + schema + " CASCADE");
    await db.end();
  });
  await db.query(await readFile("db/schema.sql", "utf8"));
  await db.query(
    "INSERT INTO posts (title,slug,content,published) VALUES ('Legacy','legacy','Before migration',true)",
  );
  await cp(".next/static", ".next/standalone/.next/static", {
    recursive: true,
  });
  const password = randomUUID();
  const server = spawn(
    process.execPath,
    ["--import", "./tests/fixtures/reports.mjs", ".next/standalone/server.js"],
    {
      env: {
        ...process.env,
        HOSTNAME: "127.0.0.1",
        PORT: "35203",
        DATABASE_URL: url.href,
        REPORTS_ORIGIN: "https://reports.example.com",
        REPORTS_READER_TOKEN: randomUUID(),
        REPORTS_APPS: "shop",
        ADMIN_PASSWORD: password,
        SESSION_SECRET: randomUUID(),
        RENDIMIENTO_STATS_URL: "http://127.0.0.1:1",
      },
      stdio: "inherit",
    },
  );
  t.after(() => server.kill());
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error("Test server stopped");
    if (await fetch(endpoint + "/admin/login").catch(() => null)) break;
    await delay(100);
  }
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 850 } });
  page.setDefaultTimeout(8000);
  await page.route("**/*", (route) =>
    route
      .request()
      .url()
      .startsWith(endpoint + "/")
      ? route.continue()
      : route.abort(),
  );
  const open = (route) => page.goto(endpoint + route);
  const press = (text) => page.getByRole("button", { name: text }).click();
  const save = async () => {
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.locator("[name=approve]").waitFor();
  };
  const publicPost = (slug) => fetch(endpoint + "/blog/" + slug);
  await page.goto(endpoint + "/?lang=en", {waitUntil: "domcontentloaded", timeout: 30000});
  await page.getByRole("link", {name:"Private editor"}).waitFor();
  await page.goto(endpoint + "/?lang=es", {waitUntil: "domcontentloaded", timeout: 30000});
  await page.getByRole("link", {name:"Editor privado"}).click();
  await page.waitForURL(endpoint+"/admin/login");
  assert.equal(await page.getByRole("navigation",{name:"Área privada"}).count(),0);
  await page.fill("[name=password]", password);
  await page.click("button");
  await page.waitForURL(endpoint + "/admin");
  await page.getByText("Legacy", { exact: true }).waitFor();
  assert.equal((await publicPost("legacy")).status, 200);

  await t.test("Private navigation on mobile and desktop", async () => {
    const nav = page.getByRole("navigation", {name:"Área privada"});
    for (const width of [1280, 360]) {
      await page.setViewportSize({width, height:850});
      for (const label of ["Nueva entrada", "Informes", "Publicaciones"]) {
        await nav.getByRole("link", {name:label}).click();
        await nav.locator('[aria-current="page"]').filter({hasText:label}).waitFor();
        assert.ok(await nav.evaluate(el => el.scrollWidth <= el.clientWidth));
      }
    }
  });

  async function load(n) {
    await open("/admin/informes");
    await page.fill("[name=version]", String(n));
    await press("Abrir en el editor");
  }
  await t.test(
    "[encargo 203.1] Only an authorized admin can initiate a read",
    async () => {
      assert.equal(
        (await fetch(endpoint + "/admin/informes", { redirect: "manual" }))
          .status,
        307,
      );
      await load(98);
      await page.getByText("No se pudo importar.", { exact: false }).waitFor();
      assert.equal(
        (
          await db.query(
            "SELECT count(*) FROM posts WHERE report_key IS NOT NULL",
          )
        ).rows[0].count,
        "0",
      );
      await load(14);
      await page.waitForURL("**/edit");
      const body = await page.inputValue("[name=content]");
      assert.match(body, /Pedidos publicados: 1/);
      assert.doesNotMatch(body, /Never display remote text/);
      const { rows } = await db.query(
        "SELECT published,slug FROM posts WHERE report_key IS NOT NULL",
      );
      assert.equal(rows.length, 1);
      assert.equal(rows[0].published, false);
      assert.equal((await publicPost(rows[0].slug)).status, 404);
    },
  );
  await t.test(
    "Only reviewed changes enter the draft, without saving or duplicating",
    async () => {
      await page.getByText("Cambios de shop · Versión 14").click();
      await press("Consultar cambios");
      await page.getByLabel("Descripción 1").waitFor();
      assert.equal(
        await page.getByRole("checkbox", { name: /Incluir cambio/ }).count(),
        2,
      );
      assert.equal(
        await page.getByLabel("Descripción 1").inputValue(),
        "Nuevo buscador",
      );
      const body = page.locator("[name=content]");
      assert.doesNotMatch(await body.inputValue(), /Nuevo buscador/);
      await page.getByLabel("Incluir cambio 1").check();
      await page.getByLabel("Descripción 1").fill("Búsqueda por fecha");
      await page.getByLabel("Tipo de cambio 1").selectOption("Mejora");
      await press("Añadir al borrador (1)");
      assert.match(await body.inputValue(), /Mejora:.*Búsqueda por fecha/);
      assert.doesNotMatch(await body.inputValue(), /oculto/);
      assert.ok(await page.getByText("Añadir al borrador (0)").isDisabled());
      await page.getByLabel("Incluir cambio 2").check();
      await press("Añadir al borrador (1)");
      assert.equal(
        await page.locator('img[src*="example.com/test"]').count(),
        0,
      );
      assert.doesNotMatch(
        (
          await db.query(
            "SELECT content FROM posts WHERE report_key IS NOT NULL",
          )
        ).rows[0].content,
        /Búsqueda por fecha/,
      );
    },
  );
  await t.test(
    "[encargo 203.2] An offline source does not affect local editing",
    async () => {
      await load(99);
      await page.getByText("No se pudo importar.", { exact: false }).waitFor();
      assert.equal((await publicPost("legacy")).status, 200);
      await open("/admin");
      await page
        .locator("article")
        .filter({ hasText: "shop · Versión 14" })
        .getByText("Editar", { exact: true })
        .click();
      await page.fill("[name=content]", "Texto editado localmente");
      await save();
    },
  );
  await t.test(
    "[encargo 203.3] A second import preserves the same draft",
    async () => {
      await load(14);
      await page.waitForURL("**/edit");
      assert.equal(
        await page.inputValue("[name=content]"),
        "Texto editado localmente",
      );
      assert.equal(
        (
          await db.query(
            "SELECT count(*) FROM posts WHERE report_key IS NOT NULL",
          )
        ).rows[0].count,
        "1",
      );
    },
  );
  await t.test(
    "Monthly reports validate totals and preserve edits",
    async () => {
      async function month(mes) {
        await open("/admin/informes");
        await page.fill("[name=mes]", mes);
        await press("Abrir resumen mensual");
      }
      await month("2026-02");
      await page.getByText("No se pudo importar.", { exact: false }).waitFor();
      await month("2026-01");
      await page.waitForURL("**/edit");
      const body = await page.inputValue("[name=content]");
      assert.match(body, /Versión 13 · Pedidos: 1/);
      assert.match(body, /Versión 14 · Pedidos: 2/);
      assert.doesNotMatch(body, /Never display/);
      assert.equal(
        (await publicPost(await page.inputValue("[name=slug]"))).status,
        404,
      );
      await page.getByText("Cambios de shop · Mes 2026-01").click();
      await press("Consultar cambios");
      await page.getByLabel("Descripción 3").waitFor();
      assert.equal(
        await page.getByRole("checkbox", { name: /Incluir cambio/ }).count(),
        3,
      );
      assert.equal(await page.inputValue("[name=content]"), body);
      await page.getByLabel("Incluir cambio 3").check();
      await press("Añadir al borrador (1)");
      assert.match(
        await page.inputValue("[name=content]"),
        /Versión 13 · Otra versión/,
      );
      assert.doesNotMatch(
        await page.inputValue("[name=content]"),
        /Nuevo buscador|Fuera del mes/,
      );
      await page.fill("[name=content]", "Mi resumen mensual");
      await save();
      await month("2026-01");
      await page.waitForURL("**/edit");
      assert.equal(
        await page.inputValue("[name=content]"),
        "Mi resumen mensual",
      );
      assert.equal(
        (
          await db.query(
            "SELECT count(*) FROM posts WHERE report_key IS NOT NULL",
          )
        ).rows[0].count,
        "2",
      );
    },
  );
});
