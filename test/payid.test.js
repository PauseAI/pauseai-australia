import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const source = readFileSync("src/payid.js", "utf8");
function setup(clipboard) {
  const number = { textContent: "85692218938", focus() { this.focused = true; } };
  const status = { textContent: "" };
  const button = { hidden: true, addEventListener(_event, handler) { this.click = handler; } };
  const nodes = { "payid-number": number, "copy-payid": button, "payid-status": status };
  const document = { getElementById: (id) => nodes[id] };
  new Function("document", "navigator", "window", source)(document, { clipboard }, {});
  return { number, status, button };
}
test("copies the PayID exactly and confirms copying rather than payment", async () => {
  const copied = [];
  const page = setup({ async writeText(text) { copied.push(text); } });
  assert.equal(page.button.hidden, false);
  await page.button.click();
  assert.deepEqual(copied, ["85692218938"]);
  assert.match(page.status.textContent, /^PayID copied\./);
});
for (const clipboard of [undefined, { async writeText() { throw new Error("Clipboard denied"); } }]) {
  test(`manual copying remains available when clipboard is ${clipboard ? "denied" : "unavailable"}`, async () => {
    const page = setup(clipboard);
    await page.button.click();
    assert.equal(page.number.focused, true);
    assert.equal(page.number.textContent, "85692218938");
    assert.match(page.status.textContent, /Select and copy/);
  });
}
test("built home page includes progressive PayID controls and closed help", () => {
  const html = readFileSync("_site/index.html", "utf8");
  assert.match(html, /PayID \(ABN\):/);
  assert.match(html, /id="payid-number"[^>]*>85692218938<\/strong>/);
  assert.match(html, /<button[^>]*id="copy-payid"[^>]*hidden/);
  assert.match(html, /<details class="payid-help">/);
  assert.match(html, /<script src="\/payid.js" defer><\/script>/);
  assert.ok(existsSync("_site/payid.js"));
});
