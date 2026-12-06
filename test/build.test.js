// Checks the built site (run `npm run build` first; `npm test` does both).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const pages = ["_site/index.html", "_site/detail/index.html", "_site/progress/index.html"];

test("every page loads consent.js and never loads GTM directly", () => {
  for (const p of pages) {
    const html = readFileSync(p, "utf8");
    assert.match(html, /<script src="\/consent\.js" defer><\/script>/, p);
    assert.doesNotMatch(html, /googletagmanager/, `${p} must not load GTM before consent`);
    assert.match(html, /data-consent-open/, `${p} has a Cookie settings link`);
  }
  assert.ok(existsSync("_site/consent.js"));
  assert.ok(existsSync("_site/consent.css"));
});
