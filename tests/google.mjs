import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

test("Google sign-in on the standalone build", async (t) => {
  const origin = "https://example.com";
  const base = "http://127.0.0.1:35198/admin/login";
  const server = spawn(
    process.execPath,
    ["--import", "./tests/fixtures/google.mjs", ".next/standalone/server.js"],
    {
      env: {
        PATH: process.env.PATH,
        HOSTNAME: "127.0.0.1",
        PORT: "35198",
        PODOI_ORIGIN: origin,
        GOOGLE_CLIENT_ID: "sample",
        GOOGLE_CLIENT_SECRET: randomUUID(),
        GOOGLE_ADMIN_EMAIL: "owner@example.com",
        GOOGLE_ADMIN_SUB: "owner",
        ADMIN_PASSWORD: randomUUID(),
        SESSION_SECRET: randomUUID(),
        ADMIN_GOOGLE_ONLY: "true",
      },
      stdio: "inherit",
    },
  );
  t.after(() => server.kill());
  for (let i = 0; i < 100; i++) {
    if (await fetch(base).catch(() => null)) break;
    await delay(100);
  }
  const html = await (await fetch(base)).text();
  assert.match(html, /Continuar con Google/);
  assert.doesNotMatch(html, /type="password"/);
  for (const kind of [
    "state",
    "nonce",
    "unverified",
    "subject",
    "email",
    "expired",
    "aud",
    "issuer",
    "valid",
  ]) {
    await t.test(kind, async () => {
      const start = await fetch(base + "/google", { redirect: "manual" });
      const redirect = new URL(start.headers.get("location"));
      assert.equal(redirect.origin, "https://accounts.google.com");
      const q = redirect.searchParams;
      assert.equal(
        q.get("redirect_uri"),
        origin + "/admin/login/google/callback",
      );
      assert.equal(q.get("scope"), "openid email");
      assert.equal(q.get("code_challenge_method"), "S256");
      const cookie = start.headers.get("set-cookie");
      assert.match(cookie, /HttpOnly/i);
      assert.match(cookie, /Secure/i);
      const params = new URLSearchParams({
        state: kind === "state" ? "other" : q.get("state"),
        code: [kind, q.get("nonce"), q.get("code_challenge")].join("."),
      });
      const response = await fetch(base + "/google/callback?" + params, {
        redirect: "manual",
        headers: { cookie: cookie.split(";")[0] },
      });
      assert.equal(response.status, 303);
      assert.equal(
        response.headers.get("location"),
        origin + (kind === "valid" ? "/admin" : "/admin/login?error=google"),
      );
      assert.equal(
        response.headers
          .getSetCookie()
          .some((c) => c.startsWith("admin_session=")),
        kind === "valid",
      );
      assert.ok(
        response.headers
          .getSetCookie()
          .some(
            (c) => c.startsWith("__Host-podoi-google=;") && c.includes("1970"),
          ),
      );
    });
  }
});
