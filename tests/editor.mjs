// Run only against an isolated test database. See docs/editor.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, cp } from "node:fs/promises";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import pg from "pg";
import { testImport } from "./import-markdown.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const endpoint = "http://127.0.0.1:35204";

test("Private editor · isolated PostgreSQL and Next standalone", async t => {
  assert.ok(process.env.TEST_DATABASE_URL, "Set TEST_DATABASE_URL for an isolated database");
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
  await db.query("INSERT INTO posts (title,slug,content,published) VALUES ('Legacy','legacy','Before migration',true)");
  await cp("public", ".next/standalone/public", { recursive: true });
  await cp(".next/static", ".next/standalone/.next/static", { recursive: true });
  const password = randomUUID();
  const server = spawn(process.execPath, [".next/standalone/server.js"], {
    env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: "35204", DATABASE_URL: url.href,
      PODOI_ORIGIN:"https://example.com", ADMIN_PASSWORD: password, SESSION_SECRET: randomUUID(), RENDIMIENTO_STATS_URL: "http://127.0.0.1:1" },
    stdio: "inherit",
  });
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
  await page.route("**/*", route => route.request().url().startsWith(endpoint + "/")
    ? route.continue() : route.abort());
  const open = route => page.goto(endpoint + route);
  const press = text => page.getByRole("button", { name: text }).click();
  const save = async () => {
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.locator("[name=approve]").waitFor();
  };
  const publicPost = slug => fetch(endpoint + "/blog/" + slug);
  await open("/admin/login");
  await page.fill("[name=password]", password);
  await page.click("button");
  await page.waitForURL(endpoint + "/admin");
  await page.getByText("Legacy", { exact: true }).waitFor();
  assert.equal((await publicPost("legacy")).status, 200);

  await t.test("Published articles use readable type and preserve the heading hierarchy", async () => {
    const title = "Cómo conecté mi blog con Rendimiento sin crear dependencias";
    const body = "# " + title + "\n\n# Informes para el blog\n\nTexto del artículo.\n\n> **Consejo:** Revise el borrador.\n\n## Qué cambió\n\n- **Cambio:** Informes opcionales\n- **Mejora:** Elegir la instancia";
    await db.query("UPDATE posts SET title=$1, content=$2 WHERE slug='legacy'", [title, body]);
    await db.query("INSERT INTO posts (title,slug,content,published,created_at) VALUES ('Older','older','Earlier',true,now()-interval '1 day')");
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      await open("/blog/legacy?lang=es");
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator("article h1").count(), 1);
      assert.equal(await page.locator("article h2").count(), 2);
      await page.locator(".story-tip").waitFor();
      assert.equal(await page.locator('.story-neighbors a[rel=prev]').getAttribute("href"),"/blog/older");
      assert.ok(await page.locator(".story-hero img").evaluate(img => img.naturalWidth > 0));
      if (width === 390) await page.locator(".story-index summary").click();
      await page.locator('.story-index a:visible').last().click();
      assert.equal(new URL(page.url()).hash,"#section-1");
      assert.equal(await page.locator(".release-changes > li").count(), 2);
      assert.equal(await page.locator(".release-changes > li").first().evaluate(el => getComputedStyle(el).color), "rgb(49, 44, 69)");
      assert.match(await page.locator("article h1").evaluate(el => getComputedStyle(el).fontFamily), /Fraunces/i);
      assert.match(await page.locator(".post-content p").first().evaluate(el => getComputedStyle(el).fontFamily), /Source.Sans.3/i);
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    await page.setViewportSize({width:390,height:850});
    await db.query("DELETE FROM posts WHERE slug='older'");
    await db.query("UPDATE posts SET title='Legacy', content='Before migration' WHERE slug='legacy'");
    await open("/admin");
  });

  await t.test("Format a selection, check preview, undo and validate links", async () => {
    await open("/admin/posts/new");
    const field = page.locator("[name=content]");
    const preview = page.getByRole("region", {name:"Vista previa del artículo"});
    const tool = name => page.getByRole("button", {name, exact:true}).click();
    for (const width of [360,1280]) {
      await page.setViewportSize({width,height:850});
      await field.fill("Mi texto");
      await field.selectText();
      await tool("Negrita");
      assert.equal(await field.inputValue(),"**Mi texto**");
      await preview.locator("strong").waitFor();
      await tool("Deshacer formato");
      assert.equal(await field.inputValue(),"Mi texto");
      await tool("Subtítulo");
      await preview.getByRole("heading",{name:"Mi texto"}).waitFor();
      await field.fill("Primero\nSegundo");
      await field.selectText();
      await tool("Pasos");
      assert.equal(await preview.locator("ol li").count(),2);
      await field.fill("Una idea");
      await tool("Consejo");
      await preview.locator(".story-tip").waitFor();
      await field.fill("~~~");
      await tool("Código");
      await preview.locator("pre code").waitFor();
      await field.fill("Ejemplo");
      await field.selectText();
      await tool("Enlace");
      await page.getByLabel("Dirección HTTPS").fill("javascript:bad");
      await tool("Insertar");
      await page.getByText(/Escriba una dirección completa/).waitFor();
      assert.equal(await field.inputValue(),"Ejemplo");
      await page.getByLabel("Dirección HTTPS").fill("https://example.com/post");
      await tool("Insertar");
      await preview.locator('a[href="https://example.com/post"]').waitFor();
      await tool("Imagen");
      await page.getByLabel("Descripción de la imagen").fill("Portada");
      await page.getByLabel("Dirección HTTPS").fill("https://example.com/cover.png");
      await tool("Insertar");
      await preview.locator('img[alt="Portada"]').waitFor({state:"attached"});
      await tool("Ampliar vista previa");
      assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
      await tool("Volver a vista dividida");
    }
    await page.setViewportSize({width:390,height:850});
    assert.equal((await db.query("SELECT count(*) FROM posts")).rows[0].count,"1");
  });

  await t.test("Private history restores a draft without replacing the public snapshot", async () => {
    const {rows:[{id}]}=await db.query("INSERT INTO posts (slug,title,content,published,language) VALUES ('history','Bitácora privada','Versión aprobada',true,'es') RETURNING id");
    const base="/admin/posts/"+id;
    await open(base+"/history");
    await page.getByText(/Aún no hay revisiones/).waitFor();
    assert.equal((await fetch(endpoint+base+"/history",{redirect:"manual"})).status,307);
    for(const text of ["Primer texto privado","Segundo texto privado"]){
      await open(base+"/edit");
      await page.fill("[name=content]",text);
      await save();
    }
    await page.getByRole("link",{name:"Historial"}).click();
    await page.locator("article").getByText("Primer texto privado").waitFor();
    const links=page.getByRole("navigation",{name:"Revisiones anteriores"});
    assert.equal(await links.getByRole("link").count(),2);
    await links.getByText(/Revisión 1 · Publicada/).click();
    await page.locator("article").getByText("Versión aprobada").waitFor();
    await links.getByText(/Revisión 2 · Borrador/).click();
    await page.locator("article").getByText("Primer texto privado").waitFor();
    await page.check("[name=confirm]");
    await press("Restaurar como borrador");
    await page.waitForURL("**/review");
    await page.locator("article").getByText("Primer texto privado").waitFor();
    const visible=await (await publicPost("history")).text();
    assert.match(visible,/Versión aprobada/);
    assert.doesNotMatch(visible,/texto privado/);
    await open(base+"/history");
    await page.locator("article").getByText("Segundo texto privado").waitFor();
    await db.query("UPDATE posts SET revision=revision+1 WHERE id=$1",[id]);
    await page.check("[name=confirm]");
    await press("Restaurar como borrador");
    await page.getByText(/La entrada cambió en otra pestaña/).waitFor();
    assert.equal((await db.query("SELECT content FROM post_drafts WHERE post_id=$1",[id])).rows[0].content,"Primer texto privado");
    await db.query("DELETE FROM posts WHERE id=$1",[id]);
    assert.equal((await db.query("SELECT count(*) FROM post_history WHERE post_id=$1",[id])).rows[0].count,"0");
  });

  await testImport(t, { page, db, open, press, save, publicPost });

  await t.test("[encargo 204.1] Save and reopen a Spanish tutorial offline", async () => {
    await open("/admin/posts/new");
    assert.match(await page.inputValue("textarea"), /## Mejoras/);
    await page.selectOption("[name=section]", "tutorial");
    assert.equal(await page.inputValue("textarea"), "");
    await page.fill("[name=title]", "Guía local");
    await page.fill("textarea", "Texto secreto de prueba");
    await save();
    await page.reload();
    await page.getByText("Texto secreto de prueba").waitFor();
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    const { rows } = await db.query("SELECT language, section FROM posts WHERE slug='guia-local'");
    assert.deepEqual(rows, [{ language: "es", section: "tutorial" }]);
  });

  await t.test("[encargo 204.2] Visitors cannot read drafts or authorize a publication", async () => {
    assert.equal((await publicPost("guia-local")).status, 404);
    assert.equal((await fetch(page.url(), {redirect:"manual"})).status, 307);
    const current = await page.context().cookies();
    await page.context().clearCookies();
    await page.check("[name=approve]");
    const denied = page.waitForResponse(r => r.request().method() === "POST");
    await press("Publicar esta revisión");
    const response = await denied;
    assert.equal(response.status(), 307);
    assert.match(response.headers().location, /admin\/login/);
    assert.equal((await publicPost("guia-local")).status, 404);
    await page.context().addCookies(current);
  });

  await t.test("[encargo 204.3] Edit and approve a revision independently of its translation", async () => {
    await open("/admin");
    await page.locator("article").filter({hasText:"Guía local"}).getByText("Crear versión en inglés").click();
    await page.fill("[name=title]", "Local guide");
    await page.fill("textarea", "English draft");
    await save();
    const {rows} = await db.query("SELECT DISTINCT translation_group FROM posts WHERE section='tutorial'");
    assert.equal(rows.length, 1);
    await open("/admin");
    await page.locator("article").filter({hasText:"Guía local"}).getByText("Revisar").click();
    await page.check("[name=approve]");
    await press("Publicar esta revisión");
    await page.waitForURL(endpoint + "/admin");
    await page.locator("article").filter({hasText:"Guía local"}).getByText("Editar",{exact:true}).click();
    await page.fill("textarea", "Revisión privada");
    await page.getByLabel("Subir portada").setInputFiles("public/bitacora.webp");
    await page.getByText("Usar ilustración de la sección").waitFor();
    await save();
    const visible = await (await publicPost("guia-local")).text();
    assert.match(visible,/property="og:title" content="Guía local"/);
    assert.match(visible,/name="twitter:card" content="summary_large_image"/);
    assert.match(visible,/https:\/\/example.com\/blog\/guia-local\/portada\?v=/);
    assert.doesNotMatch(visible,/<link[^>]+hreflang="en"/i);
    const map=await (await fetch(endpoint+"/sitemap.xml")).text();
    assert.match(map,/guia-local/);
    assert.doesNotMatch(map,/local-guide|\/admin/);
    const share=slug=>fetch(endpoint+"/blog/"+slug+"/portada");
    assert.equal((await share("local-guide")).status,404);
    const before=await share("guia-local");
    assert.equal(before.headers.get("content-type"),"image/jpeg");
    const firstImage=Buffer.from(await before.arrayBuffer());
    assert.match(visible, /Texto secreto de prueba/);
    assert.doesNotMatch(visible, /Revisión privada/);
    assert.match(visible, /tutorial\.webp/);
    assert.doesNotMatch(visible, /data:image\/webp;base64/);
    assert.match(await page.getByAltText("Portada de esta revisión").getAttribute("src"), /^data:image\/webp;base64/);
    await page.check("[name=approve]");
    await press("Publicar esta revisión");
    await page.waitForURL(endpoint + "/admin");
    assert.match(await (await publicPost("guia-local")).text(), /Revisión privada/);
    assert.match(await (await publicPost("guia-local")).text(),/data:image\/webp;base64/);
    assert.equal((await publicPost("local-guide")).status, 404);
    assert.ok(!firstImage.equals(Buffer.from(await (await share("guia-local")).arrayBuffer())));
    await page.locator("article").filter({hasText:"Guía local"}).getByText("Retirar del sitio").click();
    await page.locator("article").filter({hasText:"Guía local"}).getByText("Eliminar").waitFor();
    assert.equal((await publicPost("guia-local")).status, 404);
    assert.equal((await share("guia-local")).status,404);
    await page.locator("article").filter({hasText:"Local guide"}).getByText("Editar",{exact:true}).click();
    assert.equal(await page.inputValue("textarea"), "English draft");
  });
});
