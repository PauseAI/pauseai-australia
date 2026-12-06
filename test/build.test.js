// Checks the built site (run `npm run build` first; `npm test` does both).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const { gaMeasurementId } = JSON.parse(readFileSync("src/_data/site.json", "utf8"));

const pages = ["_site/index.html", "_site/detail/index.html", "_site/progress/index.html"];

test("every page loads consent.js and never loads Google analytics directly", () => {
  for (const p of pages) {
    const html = readFileSync(p, "utf8");
    assert.ok(html.includes(`<script src="/consent.js" data-ga-id="${gaMeasurementId}" defer></script>`), `${p} passes the measurement ID from src/_data/site.json`);
    assert.doesNotMatch(html, /googletagmanager/, `${p} must not load analytics before consent`);
    assert.match(html, /<button[^>]*data-consent-open[^>]*hidden/, `${p} has a Cookie settings button, hidden until consent.js runs`);
  }
  assert.ok(existsSync("_site/consent.js"));
  assert.ok(existsSync("_site/consent.css"));
  assert.match(gaMeasurementId, /^G-[A-Z0-9]+$/, "src/_data/site.json gaMeasurementId looks like a GA4 ID");
});
