// Use only with an isolated TEST_DATABASE_URL. No real model or credentials.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { readFile, cp } from "node:fs/promises";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import pg from "pg";

const { chromium } = createRequire(import.meta.url)("playwright");
const endpoint = "http://127.0.0.1:35201";
const path = "/api/editor/proposal";

test("Optional editorial assistance", async t => {
  assert.ok(process.env.TEST_DATABASE_URL, "Use an isolated database");
  const schema = "assistant_" + randomUUID().replaceAll("-", "");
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
  const calls = [];
  let fail = false;
  const provider = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    calls.push({ path: req.url, ...JSON.parse(body) });
    const call = calls.at(-1);
    if (call.messages[0].content.includes("TITLE:")) {
      const material = call.messages[1].content;
      if (material.includes("Respuesta del autor: Fallo")) return res.writeHead(500).end();
      if (material === "Informe 2026 con 15 cambios y 3 temas") return res.end(JSON.stringify({message:{content:"TITLE: Mi año 2026\nEXCERPT: 15 cambios\nTAGS: 3 temas\nBODY:\nMejoré el editor."}}));
      if (material.startsWith("Resumen de prueba")) return res.end(JSON.stringify({message:{content:"TITLE: Mi mes\nEXCERPT: Cambios\nTAGS: Podoi\nBODY:\nMejoré el editor.\n- [por confirmar] ¿Qué impacto tuvo?\n[REVIEW] ¿Cómo lo comprobó?"}}));
      if (material === "Unavailable") return res.writeHead(500).end("private provider detail");
      if (material === "Truncated") return res.end(JSON.stringify({done_reason:"length", message:{content:"BODY: Cut"}}));
      if (material === "Markdown") return res.end(JSON.stringify({message:{content:"Aquí tiene:\n**Título:** Mi historia\n## Resumen\nMi resumen\n**Etiquetas:** Blog, Viajes\n\n## Mis viajes\nUna tarde en la plaza."}}));
      if (material === "Partial") return res.end(JSON.stringify({message:{content:"**Título:** Prueba\nCuerpo:\nTexto recuperado."}}));
      const article = call.messages[0].content.includes("Translate the entire")
        ? {title:"My notebook", excerpt:"A personal log", tags:["Notes","Podoi"], body:"I added a notebook."}
        : {title:"Mi bitácora", excerpt:"Un registro personal", tags:["Notas","Podoi"], body:"Agregué una bitácora."};
      const answer = material === "Incomplete" ? "TITLE: Missing body" :
        `TITLE: ${article.title}\nEXCERPT: ${article.excerpt}\nTAGS: ${article.tags.join(", ")}\nBODY:\n${article.body}`;
      return res.end(JSON.stringify({message:{content:answer}}));
    }
    if (calls.at(-1).messages[1].content === "Slow response") await delay(65000);
    if (calls.at(-1).messages[1].content === "Manual edit") {
      return res.end(JSON.stringify({ message: { content: "Edición manual" } }));
    }
    if (fail) return res.writeHead(503).end("private provider detail");
    res.end(JSON.stringify({ message: { content: "## Example\n\nNew result 54" } }));
  });
  await new Promise(resolve => provider.listen(0, "127.0.0.1", resolve));
  t.after(() => provider.close());
  await cp(".next/static", ".next/standalone/.next/static", { recursive: true });
  const password = randomUUID();
  const server = spawn(process.execPath, [".next/standalone/server.js"], {
    env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: "35201", DATABASE_URL: url.href,
      ADMIN_PASSWORD: password, ADMIN_GOOGLE_ONLY: "false", SESSION_SECRET: randomUUID(),
      PODOI_OLLAMA_ORIGIN: "http://127.0.0.1:" + provider.address().port, PODOI_OLLAMA_MODEL: "stub" },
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
  await page.route("**/*", r => r.request().url().startsWith(endpoint + "/") ? r.continue() : r.abort());
  const request = { text: "example", language: "es", mode: "draft", consent: true };
  assert.equal((await page.request.post(endpoint + path, { data: request })).status(), 401);
  await page.goto(endpoint + "/admin/login");
  await page.fill("[name=password]", password);
  await page.click("button");
  await page.waitForURL(endpoint + "/admin");
  await page.getByRole("link", { name: "Nueva entrada" }).click();
  await page.locator("[name=content]").waitFor();
  // Send the secure session cookie using Chromium's loopback policy, just
  // like the editor does. Playwright's API client can omit it over HTTP.
  const withoutConsent = await page.evaluate(async ({ path, data }) => {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return response.status;
  }, { path, data: { ...request, consent: false } });
  assert.equal(withoutConsent, 400);
  const press = name => page.getByRole("button", { name }).click();
  const send = page.getByRole("button", { name: "Solicitar propuesta" });
  const consent = page.getByRole("checkbox", { name: /Autorizo enviar/ });
  const content = page.locator("[name=content]");
  const source = "Según https://example.com/data hubo 42 viajes.";
  const current = "Private draft";
  await t.test("[encargo 201.1] Review changes without losing the original", async () => {
    await page.selectOption("[name=language]", "en");
    await page.fill("[name=title]", "Private title");
    await content.fill(current);
    await page.getByText("Asistencia opcional de escritura").click();
    await page.getByLabel("Material que se enviará").fill(source);
    await page.getByLabel("Tarea").selectOption("translate");
    assert.equal(await send.isDisabled(), true);
    assert.equal(calls.length, 0);
    await consent.check();
    await send.click();
    await page.getByText("Revise los cambios").waitFor();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, "/api/chat");
    assert.equal(calls[0].model, "stub");
    assert.equal(calls[0].think, false);
    assert.match(calls[0].messages[0].content, /Translate faithfully in English/);
    assert.equal(calls[0].messages[1].content, source);
    assert.doesNotMatch(JSON.stringify(calls), /Private/);
    assert.equal(await content.inputValue(), current);
    assert.equal(await consent.isChecked(), false);
    await page.getByRole("status").filter({ hasText: /Cifras que no se incluyeron.*42/ }).waitFor();
    assert.equal(await page.getByRole("alert").filter({hasText:/42/}).count(),0);
    await page.getByText(/Cifras sin respaldo.*54/).waitFor();
    await page.locator("ins").filter({ hasText: "https://example.com/data" }).waitFor();
    await page.locator("del").filter({ hasText: current }).waitFor();
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await content.fill("Concurrent edit");
    assert.ok(await page.getByRole("button", { name: "Usar en el editor" }).isDisabled());
    await press("Descartar");
    assert.equal(await content.inputValue(), "Concurrent edit");
  });

  await t.test("[encargo 201.2] Applying a suggestion never saves or publishes", async t => {
    await consent.check();
    await send.click();
    await press("Usar en el editor");
    assert.match(await content.inputValue(), /New result 54/);
    assert.equal((await db.query("SELECT * FROM posts")).rowCount, 0);
    assert.equal((await db.query("SELECT * FROM post_drafts")).rowCount, 0);
    await press("Deshacer propuesta");
    assert.equal(await content.inputValue(), "Concurrent edit");
    await t.test("A proposal survives the old 60-second limit", async () => {
      const result = await page.evaluate(async ({ path, data }) => {
        const response = await fetch(path, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let body = "", pulses = 0;
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          const text = decoder.decode(chunk.value, { stream: true });
          if (!text.trim()) pulses++;
          body += text;
        }
        return { pulses, proposal: JSON.parse(body).proposal };
      }, { path, data: { ...request, text: "Slow response" } });
      assert.ok(result.pulses >= 2);
      assert.match(result.proposal, /New result 54/);
    });
    fail = true;
    await consent.check();
    await send.click();
    await page.getByText(/Ollama devolvió un error .*503/).waitFor();
    await content.fill("Manual edit");
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.getByText("Manual edit").waitFor();
    assert.equal((await db.query("SELECT * FROM posts WHERE published")).rowCount, 0);
  });

  await t.test("A linked translation without figures saves as a private draft", async () => {
    fail = false;
    const { id } = (await db.query("SELECT id FROM posts WHERE slug='private-title'")).rows[0];
    await page.goto(endpoint + "/admin/posts/new?from=" + id);
    await page.getByText("Asistencia opcional de escritura").click();
    await press("Copiar original");
    await consent.check();
    await send.click();
    await page.getByText("Revise los cambios").waitFor();
    assert.equal(await page.getByText(/no contiene cifras/).count(), 0);
    await press("Usar en el editor");
    await page.getByText(/Escriba el título para guardar/).waitFor();
    await press("Guardar borrador");
    assert.equal(await content.inputValue(), "Edición manual");
    await page.fill("[name=title]", "Guía traducida");
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.getByText("Edición manual").waitFor();
    const pair = await db.query("SELECT language, content, published FROM posts WHERE translation_group = (SELECT translation_group FROM posts WHERE id=$1) ORDER BY language", [id]);
    assert.deepEqual(pair.rows, [
      {language:"en", content:"Manual edit", published:false},
      {language:"es", content:"Edición manual", published:false},
    ]);
  });

  await t.test("Review, undo and save a full bilingual pair without publishing", async t => {
    await page.goto(endpoint + "/admin/posts/new");
    const title = page.locator("[name=title]");
    const excerpt = page.locator("[name=excerpt]");
    const tags = page.locator("[name=tags]");
    await title.fill("Mi nota");
    await excerpt.fill("Resumen inicial");
    await tags.fill("Notas");
    await content.fill("Agregué una bitácora a Podoi.");
    await page.getByText("Asistencia opcional de escritura").click();
    await press("Preparar artículo completo");
    const material = page.getByLabel("Material que se enviará");
    assert.match(await material.inputValue(), /Resumen inicial/);
    await consent.check();
    await t.test("Author chooses voice and reviews questions separately", async () => {
      const style = page.getByLabel("Estilo de redacción");
      await style.selectOption("polish");
      assert.ok(await send.isDisabled());
      await style.selectOption("monthly");
      assert.ok(await send.isDisabled());
      await material.fill("Resumen de prueba");
      await consent.check();
      const details = page.getByLabel("Incluir versiones");
      await details.check();
      assert.ok(await send.isDisabled());
      await consent.check();
      await send.click();
      await page.getByRole("heading",{name:"Preguntas para usted"}).waitFor();
      assert.match(calls.at(-1).messages[0].content,/monthly retrospective/);
      assert.match(calls.at(-1).messages[0].content,/remove repeated takeaways/);
      assert.match(calls.at(-1).messages[0].content,/Keep supplied release numbers/);
      await page.getByText("¿Qué impacto tuvo?",{exact:true}).waitFor();
      const answer = page.getByLabel("¿Qué impacto tuvo?");
      const regenerate = page.getByRole("button", {name:"Regenerar con mis respuestas"});
      await consent.check();
      await answer.fill("Fallo");
      assert.ok(await regenerate.isDisabled());
      await consent.check();
      await regenerate.click();
      await page.getByText(/Ollama devolvió un error .*500/).waitFor();
      assert.equal(await answer.inputValue(),"Fallo");
      assert.equal(await content.inputValue(),"Agregué una bitácora a Podoi.");
      await answer.fill("Lo usé en el teléfono.");
      await consent.check();
      await regenerate.click();
      await regenerate.waitFor();
      assert.match(calls.at(-1).messages[1].content,/Respuesta del autor: Lo usé en el teléfono/);
      assert.doesNotMatch(calls.at(-1).messages[1].content,/Cómo lo comprobó/);
      assert.equal(await material.inputValue(),"Resumen de prueba");
      await page.getByRole("region",{name:"Vista de lectura"}).getByText("Mejoré el editor.").waitFor();
      await answer.fill("");
      await press("Usar en el editor");
      assert.equal(await content.inputValue(),"Mejoré el editor.");
      await press("Deshacer propuesta");
      await details.uncheck();
      await style.selectOption("personal");
    });
    await material.fill("Resumen de prueba\n- **Cambio:** Versión 29 · Menú\n- Versión 29 · Pedidos: 15 · Actualizaciones de dependencias: 0");
    await consent.check();
    await send.click();
    await page.getByText("Revise los cambios").waitFor();
    assert.match(calls.at(-1).messages[1].content,/Menú/);
    assert.doesNotMatch(calls.at(-1).messages[1].content,/Versión 29|Pedidos: 15/);
    await material.fill("Informe 2026 con 15 cambios y 3 temas");
    await consent.check();
    await send.click();
    await page.getByText("Revise los cambios").waitFor();
    await page.getByRole("region",{name:"Vista de lectura"}).getByText("Mi año 2026").waitFor();
    assert.equal(await page.getByText(/Cifras (ausentes|que no se incluyeron|sin respaldo)/).count(),0);
    await material.fill("Incomplete");
    assert.ok(await send.isDisabled());
    await consent.check();
    await send.click();
    await page.getByText(/No se distinguió el cuerpo/).waitFor();
    await t.test("An unrecognized answer can be edited locally without resending", async () => {
      const count = calls.length;
      const recovered = page.getByLabel("Texto recuperado");
      assert.equal(await recovered.inputValue(), "TITLE: Missing body");
      await recovered.fill("Conservar este texto.");
      await press("Comparar sin volver a enviar");
      assert.equal(await content.inputValue(), "Agregué una bitácora a Podoi.");
      await press("Usar en el editor");
      assert.equal(await content.inputValue(), "Conservar este texto.");
      assert.equal(await title.inputValue(), "Mi nota");
      assert.equal(await tags.inputValue(), "Notas");
      await press("Deshacer propuesta");
      assert.equal(calls.length, count);
    });
    await t.test("Spanish Markdown headers without BODY keep all four fields", async () => {
      await material.fill("Markdown");
      await consent.check();
      await send.click();
      await press("Usar en el editor");
      assert.equal(await title.inputValue(), "Mi historia");
      assert.equal(await tags.inputValue(), "Blog, Viajes");
      assert.equal(await excerpt.inputValue(), "Mi resumen");
      assert.equal(await content.inputValue(), "## Mis viajes\nUna tarde en la plaza.");
      await press("Deshacer propuesta");
    });
    for (const [sample, message] of [["Unavailable", /Ollama devolvió un error .*500/], ["Truncated", /respuesta quedó truncada/], ["Partial", /Faltan estos datos/]]) {
      const before = calls.length;
      await material.fill(sample);
      await consent.check();
      await send.click();
      await page.getByText(message).waitFor();
      assert.equal(calls.length, before + 1);
      assert.equal(await page.getByText("private provider detail").count(), 0);
    }
    await press("Usar en el editor");
    assert.equal(await content.inputValue(), "Texto recuperado.");
    assert.equal(await excerpt.inputValue(), "Resumen inicial");
    assert.equal(await tags.inputValue(), "Notas");
    await press("Deshacer propuesta");
    assert.equal(await title.inputValue(),"Mi nota");
    await press("Preparar artículo completo");
    const requestFull = async () => {
      await consent.check();
      await send.click();
      await page.getByText("Revise los cambios").waitFor();
      assert.equal(calls.at(-1).format, undefined);
    };
    await requestFull();
    await excerpt.fill("Cambio reciente");
    assert.ok(await page.getByRole("button",{name:"Usar en el editor"}).isDisabled());
    await press("Descartar");
    await press("Preparar artículo completo");
    await requestFull();
    await press("Usar en el editor");
    assert.equal(await title.inputValue(),"Mi bitácora");
    assert.equal(await tags.inputValue(),"Notas, Podoi");
    assert.equal(await excerpt.inputValue(),"Un registro personal");
    await press("Deshacer propuesta");
    assert.equal(await title.inputValue(),"Mi nota");
    assert.equal(await excerpt.inputValue(),"Cambio reciente");
    assert.equal(await tags.inputValue(),"Notas");
    assert.equal(await content.inputValue(),"Agregué una bitácora a Podoi.");
    await requestFull();
    await press("Usar en el editor");
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.getByText("Crear versión en inglés").click();
    await page.getByText("Asistencia opcional de escritura").click();
    await press("Preparar traducción completa");
    assert.match(await material.inputValue(),/Mi bitácora/);
    assert.ok(await send.isDisabled());
    await requestFull();
    assert.match(calls.at(-1).messages[0].content,/in English/);
    await press("Usar en el editor");
    await press("Guardar borrador");
    await page.waitForURL("**/review");
    await page.getByText("Editar versión en español").waitFor();
    const pair = await db.query("SELECT language,title,excerpt,tags,content,published FROM posts WHERE translation_group=(SELECT translation_group FROM posts WHERE slug='mi-bitacora') ORDER BY language");
    assert.deepEqual(pair.rows,[
      {language:"en",title:"My notebook",excerpt:"A personal log",tags:["Notes","Podoi"],content:"I added a notebook.",published:false},
      {language:"es",title:"Mi bitácora",excerpt:"Un registro personal",tags:["Notas","Podoi"],content:"Agregué una bitácora.",published:false},
    ]);
  });
});
