import assert from "node:assert/strict";

export async function testImport(t, { page, db, open, press, save, publicPost }) {
  const preview = page.getByRole("region", { name: "Vista previa del archivo" });
  const choose = file => page.setInputFiles('input[type=file][accept*=".md"]', file);
  const upload = buffer => choose({ name: "guide.md", mimeType: "text/markdown", buffer });

  await t.test("[encargo 200.1] Import the 199 Markdown report offline and save a private draft", async () => {
    await open("/admin/posts/new");
    await page.getByText("Importar Markdown", { exact: true }).click();
    await page.context().setOffline(true);
    try {
      await choose("tests/fixtures/rendimiento.md");
      await preview.getByText("Informe de cambios").waitFor();
      assert.equal(await page.inputValue("[name=title]"), "");
      await press("Usar este texto");
      assert.equal(await page.inputValue("[name=title]"), "Informe de cambios");
      const body = await page.inputValue("[name=content]");
      for (const label of ["Qué se construyó", "Qué cambió", "Datos", "Mejoras"])
        assert.ok(body.includes("## " + label));
      assert.ok(body.includes("Fuente: Libreta de la aplicación"));
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    } finally {
      await page.context().setOffline(false);
    }
    await save();
    assert.equal((await publicPost("informe-de-cambios")).status, 404);
    const { rows } = await db.query("SELECT language, section, published FROM posts WHERE slug='informe-de-cambios'");
    assert.deepEqual(rows, [{ language: "es", section: "blog", published: false }]);
  });

  await t.test("[encargo 200.2] Sanitize before preview, ask before replacing and never publish", async () => {
    await open("/admin/posts/new");
    await page.getByText("Importar Markdown", { exact: true }).click();
    await page.selectOption("[name=language]", "en");
    await page.selectOption("[name=section]", "tutorial");
    await page.fill("[name=title]", "My original");
    await page.fill("[name=content]", "Unsaved");
    const requests = [];
    const track = r => { if (r.url().includes("example.com")) requests.push(r.url()); };
    page.on("request", track);
    await upload(Buffer.from([0xff, 0x80]));
    await page.getByRole("alert").filter({hasText:"UTF-8"}).waitFor();
    await upload(Buffer.alloc(201 * 1024));
    await page.getByRole("alert").filter({hasText:"200 KiB"}).waitFor();
    await upload(Buffer.from([
      "# Guide", "<script>window.executed = true</script>",
      "![remote](https://example.com/check.png)", "![image][ref]",
      "[ref]: https://example.com/second.png", "[unsafe](javascript:alert)",
      "A safe code example: `<b>`",
    ].join("\n\n")));
    await preview.getByText("Guide", {exact: true}).waitFor();
    assert.equal(await preview.locator("img,script,a[href^='javascript:']").count(), 0);
    page.once("dialog", d => d.dismiss());
    await press("Usar este texto");
    assert.equal(await page.inputValue("[name=content]"), "Unsaved");
    assert.equal(await page.inputValue("[name=title]"), "My original");
    page.once("dialog", d => d.accept());
    await press("Usar este texto");
    assert.equal(await page.inputValue("[name=title]"), "Guide");
    assert.equal(await page.inputValue("[name=language]"), "en");
    assert.equal(await page.inputValue("[name=section]"), "tutorial");
    const body = await page.inputValue("[name=content]");
    assert.doesNotMatch(body, /<script>|javascript:|!\[/);
    assert.match(body, /`<b>`/);
    assert.deepEqual(requests, []);
    page.off("request", track);
    assert.equal(await page.evaluate(() => window.executed), undefined);
    assert.equal((await db.query("SELECT id FROM posts WHERE slug='guide'")).rowCount, 0);
    assert.equal((await publicPost("guide")).status, 404);
  });
}
