import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

test("an offline navigation is temporary and never replaces the online page in cache", async () => {
  const listeners = new Map();
  const offlinePage = "<h1>İnternet bağlantısı yok</h1>";
  const origin = "https://para.example";
  let online = false;

  runInNewContext(source, {
    self: { location: { origin }, addEventListener: (type, callback) => listeners.set(type, callback) },
    caches: { open: async () => ({ match: async () => new Response(offlinePage) }) },
    fetch: async (_request, options) => {
      assert.equal(options.cache, "no-store");
      if (!online) throw new TypeError("Network unavailable");
      return new Response("<h1>Finansal Karar Defteri</h1>");
    },
    Response,
    URL,
  });

  const request = { url: `${origin}/karar-defteri`, method: "GET", mode: "navigate" };
  const navigate = () => new Promise((resolve) => listeners.get("fetch")({ request, respondWith: resolve }));
  const offline = await navigate();
  assert.equal(offline.status, 503);
  assert.equal(offline.headers.get("cache-control"), "no-store");
  assert.equal(offline.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(await offline.text(), offlinePage);

  online = true;
  const restored = await navigate();
  assert.equal(restored.status, 200);
  assert.match(await restored.text(), /Finansal Karar Defteri/);
});
