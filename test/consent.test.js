// Tests for src/consent.js, run with `npm test` (node:test, no dependencies).
// consent.js is a classic browser script, so it is loaded with a fake
// `module` and given a minimal fake window/document.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/consent.js", import.meta.url), "utf8");
const mod = { exports: {} };
new Function("module", source)(mod);
const { init, GTM_ID, STORAGE_KEY } = mod.exports;

function el(tag) {
  return {
    tagName: tag.toUpperCase(),
    children: [],
    attrs: {},
    parent: null,
    appendChild(c) { c.parent = this; this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); },
  };
}

function find(node, pred, out = []) {
  if (pred(node)) out.push(node);
  for (const c of node.children) find(c, pred, out);
  return out;
}

function page({ stored = null, cookies = "", storageThrows = false } = {}) {
  const store = new Map(stored ? [[STORAGE_KEY, stored]] : []);
  const cookieWrites = [];
  const settingsLink = el("button");
  const doc = {
    head: el("head"),
    body: el("body"),
    createElement: el,
    querySelectorAll: (sel) => (sel === "[data-consent-open]" ? [settingsLink] : []),
    get cookie() { return cookies; },
    set cookie(v) { cookieWrites.push(v); },
  };
  const win = {
    localStorage: {
      getItem: (k) => { if (storageThrows) throw new Error("blocked"); return store.has(k) ? store.get(k) : null; },
      setItem: (k, v) => { if (storageThrows) throw new Error("blocked"); store.set(k, v); },
    },
    location: { hostname: "pauseai.org.au", reloaded: 0, reload() { this.reloaded++; } },
  };
  const api = init(win, doc);
  return {
    api, win, doc, store, cookieWrites, settingsLink,
    gtmScripts: () => find(doc.head, (n) => n.tagName === "SCRIPT" && String(n.src).includes("googletagmanager.com")),
    banner: () => find(doc.body, (n) => n.className === "consent-banner")[0],
    buttons: () => find(doc.body, (n) => n.tagName === "BUTTON"),
  };
}

test("first visit: shows the banner and loads no Google script", () => {
  const p = page();
  assert.ok(p.banner(), "banner shown");
  assert.equal(p.gtmScripts().length, 0);
  assert.equal(p.win.dataLayer, undefined);
});

test("Accept loads GTM once, with analytics-only consent, and remembers it", () => {
  const p = page();
  const accept = p.buttons().find((b) => b.textContent === "Accept");
  accept.onclick();
  const scripts = p.gtmScripts();
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`);
  assert.equal(p.banner(), undefined, "banner closed");
  assert.equal(p.store.get(STORAGE_KEY), "granted");
  const consent = Array.from(p.win.dataLayer[0]);
  assert.deepEqual(consent, ["consent", "default", {
    analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  }]);
  p.api.accept();
  assert.equal(p.gtmScripts().length, 1, "not loaded twice");
});

test("Decline loads nothing and remembers it", () => {
  const p = page();
  p.buttons().find((b) => b.textContent === "Decline").onclick();
  assert.equal(p.gtmScripts().length, 0);
  assert.equal(p.banner(), undefined);
  assert.equal(p.store.get(STORAGE_KEY), "denied");
  assert.equal(p.win.location.reloaded, 0);
});

test("returning visitor who accepted: GTM loads, no banner", () => {
  const p = page({ stored: "granted" });
  assert.equal(p.gtmScripts().length, 1);
  assert.equal(p.banner(), undefined);
});

test("returning visitor who declined: nothing loads, no banner", () => {
  const p = page({ stored: "denied" });
  assert.equal(p.gtmScripts().length, 0);
  assert.equal(p.banner(), undefined);
});

test("Cookie settings reopens the banner; declining after accepting clears GA cookies and reloads", () => {
  const p = page({ stored: "granted", cookies: "_ga=GA1.1.1; _ga_VRJ4J53FC8=GS1; other=1" });
  p.settingsLink.onclick({ preventDefault() {} });
  assert.ok(p.banner(), "banner reopened");
  p.api.decline();
  assert.equal(p.store.get(STORAGE_KEY), "denied");
  assert.equal(p.win.location.reloaded, 1);
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_ga=;") && c.includes("domain=.pauseai.org.au")));
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_ga_VRJ4J53FC8=;")));
  assert.ok(!p.cookieWrites.some((c) => c.startsWith("other=")), "other cookies untouched");
});

test("blocked storage: still asks, and Accept works for the page", () => {
  const p = page({ storageThrows: true });
  assert.ok(p.banner());
  p.api.accept();
  assert.equal(p.gtmScripts().length, 1);
});
